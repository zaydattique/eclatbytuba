#!/usr/bin/env bash
# Single owner-operated VPS build + release. No release archives or public staging.
set -Eeuo pipefail
umask 077
[[ $EUID == 0 && $# -le 1 ]] || { echo "Usage: root bash deploy-vps-main.sh [--verify-only|--apply-additive]"; exit 1; }
verify=0; additive=0
case "${1:-}" in "") ;; --verify-only) verify=1;; --apply-additive) additive=1;; *) exit 1;; esac
cd "$(dirname "$0")/../.."
repo=$(pwd -P)
[[ "$repo" == /root/eclat-deploy/smtp-source ]] || { echo "Unexpected source directory"; exit 1; }
branch=$(git branch --show-current)
[[ -z "$(git status --porcelain)" && ( "$branch" == main || ( "$verify" == 1 && "$branch" == audit-100-phase-3 ) ) ]] || { echo "Clean main required; phase-3 branch allowed only for verification"; exit 1; }
sha=$(git rev-parse HEAD)
[[ "$sha" == "$(git rev-parse "origin/$branch")" && "$sha" =~ ^[a-f0-9]{40}$ ]]
base=/opt/eclatbytuba
old=$(readlink -f "$base/current")
new="$base/releases/$sha"
[[ -L "$base/current" && "$old" == "$base/releases/"* && -d "$old" ]]
exec 9>/run/lock/eclat-vps-build.lock
flock -n 9 || { echo "Eclat build already running"; exit 1; }
check_merchant(){
  local rc=0
  python3 scripts/merchant-feed-check.py || rc=$?
  case "$rc" in
    0) echo "Merchant feed verification passed.";;
    2) echo "Store deployment healthy; Merchant feed pending catalogue approvals. Do not fetch an empty feed.";;
    *) echo "Store deployment active; Merchant integration verification failed." ; return "$rc";;
  esac
}
if (( !verify )) && [[ "$old" == "$new" ]]; then python3 scripts/live-readiness.py; python3 scripts/catalogue-readiness.py; check_merchant; exit; fi
(( verify )) || [[ ! -e "$new" && ! -L "$new" ]] || { echo "Candidate already exists; inspect before reusing or deleting."; exit 1; }
systemctl is-active --quiet eclat-web.service
systemctl is-active --quiet eclat-admin.service
systemctl is-active --quiet eclat-email.timer
pid=$(systemctl show eclat-web -p MainPID --value)
nodebin=$(readlink -f "/proc/$pid/exe")
[[ "$nodebin" =~ ^/opt/eclatbytuba/runtime/node-v22\.[0-9]+\.[0-9]+-linux-(x64|arm64)/bin/node$ && -x "$nodebin" ]]
[[ $(stat -c %u "$nodebin") == 0 && $("$nodebin" -p 'process.versions.node.split(".")[0]') == 22 ]]
nodedir=$(dirname "$nodebin")
[[ -x "$nodedir/corepack" && -x /usr/lib/postgresql/16/bin/initdb ]] || { echo "Private Node Corepack and PostgreSQL 16 tools required"; exit 1; }
# No fixed multi-GiB build admission requirement. Observe actual free space.
# Leave a small emergency filesystem reserve for other services.
disk_reserve=$((256*1024*1024))
free_bytes(){ df --output=avail -B1 "$base" | tail -1; }
avail=$(free_bytes)
printf 'Available disk: %s MiB; emergency reserve: 256 MiB.\n' "$((avail/1048576))"
((avail > disk_reserve)) || { echo "Filesystem critically low; no safe scratch space."; exit 1; }
ram=$(awk '/MemAvailable:/{print int($2/1024)}' /proc/meminfo)
swap=$(awk '/SwapFree:/{print int($2/1024)}' /proc/meminfo)
# Allow the existing 2 GiB VPS to use its available swap under a bounded
# cgroup. Keep physical RAM and swap reserves for the other live services.
(( ram >= 960 && ram + swap >= 1840 )) || { echo "Insufficient RAM/swap headroom for safe build; active websites untouched."; free -m; exit 1; }
cap=$((ram-384)); if ((cap>1536)); then cap=1536; fi
swapcap=$((swap>128?swap-128:0)); if ((swapcap>1024)); then swapcap=1024; fi
(( cap+swapcap >= 1280 )) || { echo "Insufficient bounded build memory; active websites untouched."; exit 1; }
printf 'Build budget: %s MiB RAM + %s MiB swap (384 MiB RAM and at least 128 MiB available swap reserved).\n' "$cap" "$swapcap"
# Dedicated non-login builder cannot read root credentials or production service environment.
if ! id eclat-build >/dev/null 2>&1; then useradd --system --no-create-home --shell /usr/sbin/nologin eclat-build; fi
[[ "$(id -u eclat-build)" != 0 && "$(id -Gn eclat-build)" == eclat-build ]] || exit 1
candidate=$(mktemp -d "$base/releases/.build-$sha.XXXXXX")
watcher=""
cleanup(){ if [[ -n "$watcher" ]]; then kill "$watcher" 2>/dev/null || true; wait "$watcher" 2>/dev/null || true; fi; if [[ -n "$candidate" && -d "$candidate" && "$candidate" == "$base/releases/.build-$sha."* ]]; then rm -rf --one-file-system -- "$candidate"; fi; }
trap cleanup EXIT
git archive "$sha" | tar -xf - -C "$candidate"
(( $(free_bytes) > disk_reserve )) || { echo "Source extraction reached emergency disk reserve; removing only candidate."; exit 1; }
chown -Rh eclat-build:eclat-build "$candidate"
echo "Building exact $branch $sha; current release remains live."
build_unit="eclat-build-$sha-$(date +%s)"
echo "Candidate journal: journalctl -u $build_unit.service --no-pager"
(
  while sleep 2; do
    free=$(free_bytes)
    if ((free <= disk_reserve)); then
      if systemctl is-active --quiet "$build_unit.service"; then
        echo "Build reached emergency disk reserve ($((free/1048576)) MiB free); stopping only isolated candidate."
        systemctl stop "$build_unit.service" || true
        exit 0
      fi
    fi
  done
) &
watcher=$!
if systemd-run --wait --collect --unit="$build_unit" \
  -p StandardOutput=journal -p StandardError=journal \
  -p User=eclat-build -p Group=eclat-build -p MemoryMax="$cap"M -p MemorySwapMax="$swapcap"M \
  -p WorkingDirectory="$candidate" -p CPUQuota=100% -p Nice=10 -p IOWeight=25 -p PrivateTmp=true -p NoNewPrivileges=true \
  -p ProtectHome=true -p ProtectSystem=strict -p "ReadWritePaths=$candidate" \
  -p "InaccessiblePaths=/etc/eclatbytuba /srv/eclatbytuba" \
  /usr/bin/env -i PATH="$nodedir:/usr/bin:/bin" /bin/bash "$candidate/deploy/native/build-vps-candidate.sh" "$candidate"
then
  journalctl -u "$build_unit.service" --no-pager -n 30 || true
else
  rc=$?
  echo "Isolated candidate failed (exit $rc); live release unchanged."
  journalctl -u "$build_unit.service" --no-pager -n 120 || true
  exit "$rc"
fi
kill "$watcher" 2>/dev/null || true
wait "$watcher" 2>/dev/null || true
watcher=""
[[ ! -e "$candidate/.build-work" && -f "$candidate/apps/web/.next/BUILD_ID" && -f "$candidate/apps/admin/.next/BUILD_ID" ]]
[[ "$(git rev-parse HEAD)" == "$sha" && "$(git rev-parse "origin/$branch")" == "$sha" ]]
if ((verify)); then
  echo "Isolated candidate checks passed for $sha. No production switch, migration, backup or order changes."
  exit 0
fi
if ! diff -qr "$old/packages/db/prisma" "$candidate/packages/db/prisma" >/dev/null; then
  ((additive)) || { echo "Schema changed. Explicit --apply-additive approval required; live release unchanged."; exit 1; }
fi
python3 scripts/indexing-header-check.py
# Preserve live DB and media. Do not reset inventory or seed production.
backup_output=$(bash deploy/native/backup-store.sh)
printf '%s\n' "$backup_output"
backup=$(printf '%s\n' "$backup_output" | sed -n 's/^Private backup: //p')
[[ "$backup" == /var/backups/eclatbytuba/* ]]
bash deploy/native/verify-restore.sh "$backup"
(( $(df --output=avail -B1 "$base" | tail -1) >= 1073741824 )) || { echo "Disk safety reserve too low; no switch"; exit 1; }
chown -Rh root:root "$candidate"
chmod 0755 "$candidate"
for app in web admin; do install -d -o eclat -g eclat -m 0750 "$candidate/apps/$app/.next/cache"; done
printf '%s\n' "$sha" > "$candidate/.vps-build-verified"
chmod 0600 "$candidate/.vps-build-verified"
mv -T "$candidate" "$new"
candidate=""
export ECLAT_NODE_BIN="$nodebin"
args=(--prepared)
if ((additive)); then args+=(--apply-additive); fi
bash deploy/native/upgrade-release.sh "$sha" "${args[@]}"
systemctl is-active eclat-web.service eclat-admin.service eclat-email.timer
python3 scripts/live-readiness.py
python3 scripts/catalogue-readiness.py
check_merchant
df -h /
echo "Active release: $(readlink -f "$base/current")"
echo "No archive created. Previous active release retained for rollback; build scratch removed."
echo "Live buyer inbox, mobile/browser acceptance and GSC validation remain separate evidence checks."

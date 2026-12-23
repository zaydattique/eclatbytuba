#!/usr/bin/env bash
# Switch ONLY Eclat services to a verified artifact. Additive migrations require explicit approval.
set -Eeuo pipefail
[[ $EUID == 0 && $# -ge 1 && $# -le 3 && $1 =~ ^[a-f0-9]{40}$ ]] || { echo 'Usage: root bash upgrade-release.sh FULL_SHA [--apply-additive] [--prepared]'; exit 1; }
prepared=0; additive=0
for flag in "${@:2}"; do case "$flag" in --prepared) prepared=1;; --apply-additive) additive=1;; *) exit 1;; esac; done
sha=$1
nodebin=${ECLAT_NODE_BIN:-}
[[ "$nodebin" =~ ^/opt/eclatbytuba/runtime/node-v22\.[0-9]+\.[0-9]+-linux-(x64|arm64)/bin/node$ && -x "$nodebin" && $(stat -c %u "$nodebin") == 0 && $("$nodebin" -p 'process.versions.node.split(".")[0]') == 22 ]] || { echo 'Set ECLAT_NODE_BIN to private Node 22'; exit 1; }
export ECLAT_NODE_BIN
base=/opt/eclatbytuba
scriptdir=$(cd "$(dirname "$0")" && pwd -P)
# Serialize the current snapshot, migration comparison, backup, switch and rollback.
exec 8>/run/lock/eclat-native-upgrade.lock
flock -n 8 || { echo "Another Eclat upgrade is running; no switch attempted."; exit 1; }
old=$(readlink -f "$base/current" || true)
switched=0; rollback_state=not-needed; armed=0
report_exit(){
  local rc=$?
  trap - EXIT
  if ((rc != 0 && armed)); then rollback; fi
  local active
  active=$(readlink -f "$base/current" 2>/dev/null || true)
  printf 'Release result: exit=%s previous=%s active=%s switched=%s rollback=%s\n' "$rc" "$(basename "$old")" "$(basename "${active:-unknown}")" "$switched" "$rollback_state"
  exit "$rc"
}
trap report_exit EXIT
new="$base/releases/$sha"
[[ -L "$base/current" && "$old" == "$base/releases/"* && -d "$old" && "$old" != "$new" ]] || { echo 'Invalid current release or already installed'; exit 1; }
if ((prepared)); then
  [[ -d "$new" && ! -L "$new" && $(stat -c %u "$new") == 0 && -f "$new/.vps-build-verified" && ! -L "$new/.vps-build-verified" && $(stat -c %u "$new/.vps-build-verified") == 0 && $(cat "$new/.vps-build-verified") == "$sha" ]] || { echo "Prepared release verification missing"; exit 1; }
else
  sha256sum -c SHA256SUMS
  [[ $(cat COMMIT) == "$sha" ]] || { echo 'Artifact mismatch'; exit 1; }
  if [[ ! -e "$new" ]]; then bash install-release.sh "$sha"; fi
fi
[[ -d "$new" && ! -L "$new" && -f "$new/apps/web/.next/BUILD_ID" && -f "$new/apps/admin/.next/BUILD_ID" ]] || { echo 'Invalid unpacked release'; exit 1; }
# Only known additive migrations can be enabled, never modify an already shipped migration.
migrate=0
if ! diff -qr "$old/packages/db/prisma" "$new/packages/db/prisma" >/dev/null; then
  [[ "$additive" == 1 ]] || { echo 'Schema differs; explicit --apply-additive required'; exit 1; }
  for m in "$old/packages/db/prisma/migrations"/*; do
    [[ -d "$m" ]] || continue
    diff -qr "$m" "$new/packages/db/prisma/migrations/$(basename "$m")" >/dev/null || { echo 'Existing migration changed'; exit 1; }
  done
  for m in "$new/packages/db/prisma/migrations"/*; do
    [[ -d "$m" ]] || continue
    [[ -d "$old/packages/db/prisma/migrations/$(basename "$m")" ]] && continue
    case "$(basename "$m")" in
      20261209000000_durable_analytics|20261209010000_admin_audit|20261209020000_marketing_outbox|20261209030000_discount_returns|20261209040000_staff_accounts|20261209050000_marketing_events|20261213000000_review_challenges|20261214223000_shared_rate_limits|20261219000000_guides) ;;
      *) echo 'Unknown migration; abort'; exit 1;;
    esac
    if grep -Eiq '(^|;)[[:space:]]*(DROP|TRUNCATE|DELETE|UPDATE|RENAME)\b' "$m/migration.sql"; then echo 'Non-additive SQL; abort'; exit 1; fi
  done
  migrate=1
fi
if ((prepared)); then
  python3 "$new/scripts/indexing-header-check.py"
  backup_output=$(bash "$scriptdir/backup-store.sh")
  printf '%s\n' "$backup_output"
  store_backup=$(printf '%s\n' "$backup_output" | sed -n 's/^Private backup: //p')
  [[ "$store_backup" == /var/backups/eclatbytuba/* ]]
  [[ "$(cat "$store_backup/release.txt")" == "$old" ]]
  bash "$scriptdir/verify-restore.sh" "$store_backup"
  (( $(df --output=avail -B1 "$base" | tail -1) > 256 * 1024 * 1024 )) || { echo "Filesystem reached emergency reserve; no switch"; exit 1; }
fi
units=(eclat-web.service eclat-admin.service eclat-email.service eclat-email.timer)
backup=$(mktemp -d /root/eclat-upgrade.XXXXXX)
chmod 700 "$backup"
for unit in "${units[@]}"; do
  [[ -f /etc/systemd/system/$unit ]] || { echo "Missing unit $unit"; exit 1; }
  cp -p "/etc/systemd/system/$unit" "$backup/$unit"
done
timer=0
if systemctl is-active --quiet eclat-email.timer; then timer=1; fi
switch(){
 local scratch
 scratch=$(mktemp -d "$base/.switch-$sha.XXXXXX") || return 1
 if ln -s "$1" "$scratch/current" && mv -Tf "$scratch/current" "$base/current"; then
   rmdir "$scratch" || true
   return 0
 fi
 rm -f -- "$scratch/current"
 rmdir "$scratch" || true
 return 1
}
rollback(){
 armed=0
 rollback_state=failed
 echo 'Upgrade failed; restoring previous Eclat release and service units.'
 local ok=1
 systemctl stop eclat-email.timer eclat-web.service eclat-admin.service || ok=0
 switch "$old" || ok=0
 for unit in "${units[@]}"; do cp -p "$backup/$unit" "/etc/systemd/system/$unit" || ok=0; done
 systemctl daemon-reload || ok=0
 systemctl start eclat-web.service eclat-admin.service || ok=0
 if ((timer)); then systemctl start eclat-email.timer || ok=0; fi
 if [[ "$(readlink -f "$base/current")" != "$old" ]]; then ok=0; fi
 if ! systemctl is-active --quiet eclat-web.service || ! systemctl is-active --quiet eclat-admin.service; then ok=0; fi
 if ((timer)) && ! systemctl is-active --quiet eclat-email.timer; then ok=0; fi
 if ((ok)); then
   local recovered=0
   for i in $(seq 1 25); do
     if curl -fsS --max-time 3 http://127.0.0.1:3300/api/health >/dev/null && curl -fsS --max-time 3 http://127.0.0.1:3301/login >/dev/null; then recovered=1; break; fi
     sleep 2
   done
   if (( ! recovered )); then ok=0; fi
 fi
 if ((ok)); then rollback_state=restored; else echo 'Rollback incomplete: inspect Eclat units and retained backup immediately.' >&2; fi
}
systemctl stop eclat-email.timer
# Do not arm app rollback until existing email activity has drained.
for i in $(seq 1 60); do
  state=$(systemctl show -p ActiveState --value eclat-email.service)
  [[ "$state" != active && "$state" != activating && "$state" != deactivating ]] && break
  sleep 2
done
state=$(systemctl show -p ActiveState --value eclat-email.service)
if [[ "$state" == active || "$state" == activating || "$state" == deactivating ]]; then
  if ((timer)); then systemctl start eclat-email.timer; fi
  echo "Email worker still active; no application switch attempted." >&2
  exit 1
fi
armed=1
systemctl stop eclat-web.service eclat-admin.service
if ((migrate)); then
  umask 077
  runuser -u postgres -- pg_dump -Fc eclatbytuba > "$backup/eclat-before-migration.dump"
  test -s "$backup/eclat-before-migration.dump"
  pg_restore --list "$backup/eclat-before-migration.dump" >/dev/null
  systemd-run --wait --collect --pipe --property=User=eclat --property=EnvironmentFile=/etc/eclatbytuba/web.env --property=WorkingDirectory="$new/packages/db" "$nodebin" node_modules/prisma/build/index.js migrate deploy
  echo "Additive migrations applied; database backup: $backup/eclat-before-migration.dump"
fi
switch "$new"
switched=1
for unit in "${units[@]}"; do sed "s|@NODE@|$nodebin|g" "$new/deploy/native/$unit" > "/etc/systemd/system/$unit"; done
systemctl daemon-reload
systemctl start eclat-web.service eclat-admin.service
ready=0
for i in $(seq 1 25); do
 if curl -fsS --max-time 3 http://127.0.0.1:3300/api/health >/dev/null && curl -fsS --max-time 3 http://127.0.0.1:3300/ >/dev/null && curl -fsS --max-time 3 http://127.0.0.1:3301/login >/dev/null; then ready=1; break; fi
 sleep 2
done
[[ $ready == 1 ]]
if [[ -f "$new/scripts/indexing-header-check.py" ]]; then python3 "$new/scripts/indexing-header-check.py"; fi
if ((prepared)); then
  systemctl is-active --quiet eclat-web.service
  systemctl is-active --quiet eclat-admin.service
  # Check both actual service process directories, not just the current symlink.
  for app in web admin; do
    pid=$(systemctl show "eclat-$app.service" -p MainPID --value)
    [[ "$pid" =~ ^[1-9][0-9]*$ && "$(readlink -f "/proc/$pid/cwd")" == "$new/apps/$app" ]]
  done
  curl -fsS --max-time 5 http://127.0.0.1:3300/api/health | python3 -c 'import json,sys; h=json.load(sys.stdin); assert h.get("status")=="ok" and h.get("release")==sys.argv[1], "Local running release mismatch"' "$sha"
  python3 "$new/scripts/live-readiness.py" --expected-release "$sha"
fi
# The application is validated before the notification timer is allowed to run.
# A timer activation failure is an explicit operational failure, not a reason to
# revert a healthy application while an email may be in flight.
armed=0
if ((timer)); then
  systemctl start eclat-email.timer
  systemctl is-active --quiet eclat-email.timer
fi
echo "Eclat release $sha active; previous release retained at $old"
echo "Secrets, Nginx and other projects unchanged. Additive schema migration applied only when explicitly requested."

# Merchant evidence is a separate post-switch gate; never roll back uptime for held offers.
if ((prepared)); then
  catalogue_rc=0; merchant_rc=0
  python3 "$new/scripts/catalogue-readiness.py" || catalogue_rc=$?
  python3 "$new/scripts/merchant-feed-check.py" || merchant_rc=$?
  printf 'Catalogue audit exit=%s; Merchant feed exit=%s (0=technical pass, 2=no eligible offers; not Google approval).\n' "$catalogue_rc" "$merchant_rc"
  if ((catalogue_rc != 0 || (merchant_rc != 0 && merchant_rc != 2))); then exit 1; fi
fi

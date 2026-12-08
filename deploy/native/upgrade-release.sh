#!/usr/bin/env bash
# Switch ONLY Eclat services to an already verified CI artifact; no DB writes.
set -Eeuo pipefail
[[ $EUID == 0 && $# == 1 && $1 =~ ^[a-f0-9]{40}$ ]] || { echo 'Usage: root bash upgrade-release.sh FULL_SHA (from artifact directory)'; exit 1; }
sha=$1
base=/opt/eclatbytuba
old=$(readlink -f "$base/current")
new="$base/releases/$sha"
[[ -L "$base/current" && "$old" == "$base/releases/"* && -d "$old" && "$old" != "$new" ]] || { echo 'Invalid current release or already installed'; exit 1; }
sha256sum -c SHA256SUMS
[[ $(cat COMMIT) == "$sha" ]] || { echo 'Artifact mismatch'; exit 1; }
if [[ ! -e "$new" ]]; then bash install-release.sh "$sha"; fi
[[ -d "$new" && ! -L "$new" && -f "$new/apps/web/.next/BUILD_ID" && -f "$new/apps/admin/.next/BUILD_ID" ]] || { echo 'Invalid unpacked release'; exit 1; }
# This upgrade does not permit schema changes. A separate reviewed migration run is required.
diff -qr "$old/packages/db/prisma" "$new/packages/db/prisma" >/dev/null || { echo 'Database schema differs; upgrade aborted before changes'; exit 1; }
exec 9>/run/lock/eclat-native-upgrade.lock
flock -n 9 || { echo 'Another Eclat upgrade is running'; exit 1; }
units=(eclat-web.service eclat-admin.service eclat-email.service eclat-email.timer)
backup=$(mktemp -d /root/eclat-upgrade.XXXXXX)
chmod 700 "$backup"
for unit in "${units[@]}"; do
  [[ -f /etc/systemd/system/$unit ]] || { echo "Missing unit $unit"; exit 1; }
  cp -p "/etc/systemd/system/$unit" "$backup/$unit"
done
timer=0
if systemctl is-active --quiet eclat-email.timer; then timer=1; fi
switch(){ ln -s "$1" "$base/.current-$sha-$$"; mv -Tf "$base/.current-$sha-$$" "$base/current"; }
rollback(){
 trap - ERR
 echo 'Upgrade failed; restoring previous Eclat release.'
 systemctl stop eclat-email.timer eclat-web.service eclat-admin.service || true
 switch "$old"
 for unit in "${units[@]}"; do cp -p "$backup/$unit" "/etc/systemd/system/$unit"; done
 systemctl daemon-reload
 systemctl start eclat-web.service eclat-admin.service
 if ((timer)); then systemctl start eclat-email.timer; fi
 exit 1
}
trap rollback ERR
systemctl stop eclat-email.timer
# Never interrupt an email job mid-delivery.
for i in $(seq 1 60); do
  state=$(systemctl show -p ActiveState --value eclat-email.service)
  [[ "$state" != active && "$state" != activating && "$state" != deactivating ]] && break
  sleep 2
done
state=$(systemctl show -p ActiveState --value eclat-email.service)
[[ "$state" != active && "$state" != activating && "$state" != deactivating ]]
systemctl stop eclat-web.service eclat-admin.service
switch "$new"
nodebin=$(command -v node)
for unit in "${units[@]}"; do sed "s|@NODE@|$nodebin|g" "$new/deploy/native/$unit" > "/etc/systemd/system/$unit"; done
systemctl daemon-reload
systemctl start eclat-web.service eclat-admin.service
ready=0
for i in $(seq 1 25); do
 if curl -fsS --max-time 3 http://127.0.0.1:3300/api/health >/dev/null && curl -fsS --max-time 3 http://127.0.0.1:3300/ >/dev/null && curl -fsS --max-time 3 http://127.0.0.1:3301/login >/dev/null; then ready=1; break; fi
 sleep 2
done
[[ $ready == 1 ]]
if ((timer)); then systemctl start eclat-email.timer; fi
trap - ERR
echo "Eclat release $sha active; previous release retained at $old"
echo "Database, secrets, Nginx and other projects unchanged."

#!/usr/bin/env bash
# Owner-triggered promotion of an isolated, locally tested native artifact.
# No seeding, no changes to Nginx, other projects, SMTP or credentials.
set -Eeuo pipefail
umask 077
[[ $EUID == 0 && $# == 1 && $1 =~ ^[a-f0-9]{40}$ ]] || { echo "Usage: root bash deploy/native/promote-local-release.sh FULL_SHA"; exit 1; }
sha=$1
cd "$(dirname "$0")/../.."
repo=$(pwd -P)
[[ "$(git rev-parse HEAD)" == "$sha" && "$(git rev-parse origin/main)" == "$sha" ]] || { echo "Source must be synced to exact origin/main"; exit 1; }
artifact="/root/eclat-deploy/artifacts/$sha"
[[ -d "$artifact" && ! -L "$artifact" && "$(stat -c %u "$artifact")" == 0 ]] || { echo "Missing owner-transferred local artifact"; exit 1; }
for f in COMMIT SHA256SUMS UNPACKED_BYTES LOCAL_VERIFICATION.txt eclat-native.tar.gz upgrade-release.sh install-release.sh; do
  [[ -f "$artifact/$f" && ! -L "$artifact/$f" ]] || exit 1
done
[[ "$(cat "$artifact/COMMIT")" == "$sha" ]]
grep -Fq "passed for $sha." "$artifact/LOCAL_VERIFICATION.txt"
(cd "$artifact"; sha256sum -c SHA256SUMS)
cmp deploy/native/upgrade-release.sh "$artifact/upgrade-release.sh"
cmp deploy/native/install-release.sh "$artifact/install-release.sh"
pid=$(systemctl show eclat-web -p MainPID --value)
export ECLAT_NODE_BIN=$(readlink -f "/proc/$pid/exe")
[[ "$ECLAT_NODE_BIN" =~ ^/opt/eclatbytuba/runtime/node-v22\.[0-9]+\.[0-9]+-linux-(x64|arm64)/bin/node$ && -x "$ECLAT_NODE_BIN" ]]
systemctl is-active --quiet eclat-web.service
systemctl is-active --quiet eclat-admin.service
systemctl is-active --quiet eclat-email.timer
if [[ "$(readlink -f /opt/eclatbytuba/current)" != "/opt/eclatbytuba/releases/$sha" ]]; then
  backup_output=$(bash deploy/native/backup-store.sh)
  printf '%s\n' "$backup_output"
  backup=$(printf '%s\n' "$backup_output" | sed -n 's/^Private backup: //p')
  [[ "$backup" == /var/backups/eclatbytuba/* ]]
  bash deploy/native/verify-restore.sh "$backup"
  (cd "$artifact"; bash upgrade-release.sh "$sha" --apply-additive)
fi
echo "Active release: $(readlink -f /opt/eclatbytuba/current)"
systemctl is-active eclat-web.service eclat-admin.service eclat-email.timer
python3 "$repo/scripts/live-readiness.py"
df -h /
echo "Technical live checks passed. Actual buyer/merchant email receipt, owner catalogue photos, Search Console validation and marketing provider events still require acceptance."

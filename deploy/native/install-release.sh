#!/usr/bin/env bash
# Run from downloaded, reviewed CI artifact directory; no automatic DNS or Nginx changes.
set -euo pipefail
[[ $EUID = 0 ]] || { echo 'Run as root'; exit 1; }
[[ $# = 1 && $1 =~ ^[a-f0-9]{40}$ ]] || { echo 'Provide exact tested commit SHA'; exit 1; }
sha=$1
base=/opt/eclatbytuba
release=$base/releases/$sha
[[ -f /etc/eclatbytuba/web.env && -f /etc/eclatbytuba/admin.env && -f /etc/eclatbytuba/email.env ]] || { echo 'Bootstrap first'; exit 1; }
[[ ! -e $release ]] || { echo 'Release already exists'; exit 1; }
sha256sum -c SHA256SUMS
[[ $(cat COMMIT) = "$sha" ]] || { echo 'Wrong artifact commit'; exit 1; }
need=$(cat UNPACKED_BYTES)
[[ $need =~ ^[0-9]+$ ]] || exit 1
avail=$(df --output=avail -B1 "$base" | tail -1)
((avail > need + 2147483648)) || { echo 'Insufficient free space: require unpacked size plus 2 GiB headroom; no files changed'; exit 1; }
nodebin=${ECLAT_NODE_BIN:-}
[[ "$nodebin" =~ ^/opt/eclatbytuba/runtime/node-v22\.[0-9]+\.[0-9]+-linux-(x64|arm64)/bin/node$ && -x "$nodebin" && $(stat -c %u "$nodebin") == 0 ]] || { echo 'Set ECLAT_NODE_BIN to installed private Node 22'; exit 1; }
[[ $("$nodebin" -p 'process.versions.node.split(".")[0]') == 22 ]] || exit 1
install -d -m 0755 "$release"
tar -xzf eclat-native.tar.gz -C "$release" --no-same-owner
chown -R root:root "$release"
chmod 0755 "$release"
runuser -u eclat -- test -x "$release/packages/db"
for app in web admin; do
  install -d -o eclat -g eclat -m 0750 "$release/apps/$app/.next/cache"
done
# Never automatically replace an existing active deployment or existing units.
[[ ! -e $base/current ]] || { echo 'Release unpacked; existing active release unchanged. Backup and review before switching.'; exit 0; }
for unit in eclat-web.service eclat-admin.service eclat-email.service eclat-email.timer; do
  [[ ! -e /etc/systemd/system/$unit ]] || { echo "Existing unit $unit; abort"; exit 1; }
done
ln -s "$release" "$base/current"
# systemd parses secrets from root-only EnvironmentFile; use a transient unit for database setup.
systemd-run --wait --collect --pipe --unit=eclat-initial-migrate --property=User=eclat --property=EnvironmentFile=/etc/eclatbytuba/web.env --property=WorkingDirectory="$release/packages/db" "$nodebin" node_modules/prisma/build/index.js migrate deploy
systemd-run --wait --collect --pipe --unit=eclat-initial-seed --property=User=eclat --property=EnvironmentFile=/etc/eclatbytuba/web.env --property=WorkingDirectory="$release/packages/db" "$nodebin" node_modules/tsx/dist/cli.mjs src/seed.ts
for unit in eclat-web.service eclat-admin.service eclat-email.service eclat-email.timer; do
  sed "s|@NODE@|$nodebin|g" "$release/deploy/native/$unit" > "/etc/systemd/system/$unit"
done
systemctl daemon-reload
systemctl enable --now eclat-web.service eclat-admin.service
echo 'Loopback staging started. Email timer NOT enabled until real mail test. Check health and TLS separately.'

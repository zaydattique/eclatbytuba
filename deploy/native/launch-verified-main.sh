#!/usr/bin/env bash
# Owner-triggered release. No database seeding, no migration approval, no secret output.
set -Eeuo pipefail
umask 077
[[ $EUID == 0 && $# == 1 && $1 =~ ^[a-f0-9]{40}$ ]] || { echo 'Usage: root bash launch-verified-main.sh FULL_SHA'; exit 1; }
sha=$1
source=/root/eclat-deploy/smtp-source
[[ $(git -C "$source" rev-parse HEAD) == "$sha" ]] || { echo 'Source does not match requested commit'; exit 1; }
exec 8>/run/lock/eclat-launch-main.lock
flock -n 8 || { echo 'Another launch is running'; exit 1; }
python3 "$source/deploy/native/fetch-main-release.py" "$sha" --source "$source"
active=$(readlink -f /opt/eclatbytuba/current)
if [[ "$active" != "/opt/eclatbytuba/releases/$sha" ]]; then
  pid=$(systemctl show -p MainPID --value eclat-web)
  [[ "$pid" =~ ^[1-9][0-9]*$ ]]
  export ECLAT_NODE_BIN=$(readlink -f /proc/"$pid"/exe)
  [[ "$ECLAT_NODE_BIN" =~ ^/opt/eclatbytuba/runtime/node-v22\.[0-9]+\.[0-9]+-linux-(x64|arm64)/bin/node$ && -x "$ECLAT_NODE_BIN" ]]
  # Keep COD enabled and timer active as previously configured; no reactivation.
  curl -fsS --max-time 10 https://eclatbytuba.store/api/settings | python3 -c 'import json,sys; assert json.load(sys.stdin)["payments"]["cod"]["enabled"] is True'
  systemctl is-active --quiet eclat-email.timer
  backup_output=$(bash "$source/deploy/native/backup-store.sh")
  printf '%s\n' "$backup_output"
  backup=$(printf '%s\n' "$backup_output" | sed -n 's/^Private backup: //p')
  [[ "$backup" == /var/backups/eclatbytuba/* ]]
  bash "$source/deploy/native/verify-restore.sh" "$backup"
  cd "/root/eclat-deploy/artifacts/$sha"
  bash upgrade-release.sh "$sha"
fi
[[ $(readlink -f /opt/eclatbytuba/current) == "/opt/eclatbytuba/releases/$sha" ]]
for unit in eclat-web eclat-admin eclat-email.timer; do systemctl is-active --quiet "$unit"; done
curl -fsS --retry 3 --max-time 10 https://eclatbytuba.store/api/health
curl -fsS --max-time 10 https://eclatbytuba.store/api/settings | python3 -c 'import json,sys; assert json.load(sys.stdin)["payments"]["cod"]["enabled"] is True'
# Owner already authorized public indexing. The helper refuses shared vhost changes.
python3 "$source/deploy/native/enable-public-indexing.py" --apply
python3 - <<'PY'
import urllib.request,re,xml.etree.ElementTree as ET
base="https://eclatbytuba.store"
def get(path):
    with urllib.request.urlopen(base+path,timeout=20) as r:return r.read().decode(),r.headers
for path in ("/","/products","/collections/lip-gloss"):
    html,headers=get(path)
    assert not any("noindex" in x.lower() for x in headers.get_all("X-Robots-Tag",[])),path
    assert not re.search(r'<meta[^>]+name=["\']robots["\'][^>]+content=["\'][^"\']*noindex',html,re.I),path
for path in ("/cart","/wishlist","/checkout","/track"):
    _,headers=get(path)
    assert any("noindex" in x.lower() for x in headers.get_all("X-Robots-Tag",[])),path
robots,_=get("/robots.txt")
assert "Sitemap:" in robots and "OAI-SearchBot" in robots
for path in ("/sitemap.xml","/sitemap-images.xml"):ET.fromstring(get(path)[0])
print("Public crawl headers, private noindex and sitemap XML verified.")
PY
echo 'Release active. Complete one controlled owner COD order, verify both actual emails and inventory via admin. Owner submits sitemap. No order was placed automatically.'

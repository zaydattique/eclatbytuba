#!/usr/bin/env bash
# Explicit merchant activation, no inventory reset, no Nginx or other project changes.
set -Eeuo pipefail
umask 077
[[ $EUID == 0 && $# == 1 && $1 =~ ^[a-f0-9]{40}$ ]] || { echo 'Usage: bash activate-cod.sh VERIFIED_FULL_COMMIT'; exit 1; }
release=$(readlink -f /opt/eclatbytuba/current)
[[ "$release" == "/opt/eclatbytuba/releases/$1" ]] || { echo 'Verified release is not active'; exit 1; }
exec 9>/run/lock/eclat-native-upgrade.lock
flock -n 9 || exit 1
pid=$(systemctl show -p MainPID --value eclat-web)
[[ "$pid" =~ ^[1-9][0-9]*$ ]]
nodebin=$(readlink -f /proc/"$pid"/exe)
[[ "$nodebin" == /opt/eclatbytuba/runtime/*/bin/node && $("$nodebin" -p 'process.versions.node.split(".")[0]') == 22 ]] || { echo 'Supported private Node required'; exit 1; }
(cd "$release/apps/web"; "$nodebin" -e 'if(require("next/package.json").version!=="15.5.29")process.exit(1)')
for f in web admin email; do [[ -f /etc/eclatbytuba/$f.env && ! -L /etc/eclatbytuba/$f.env && $(stat -c '%u:%a' /etc/eclatbytuba/$f.env) == 0:600 ]] || exit 1; done
curl -fsS --max-time 10 https://eclatbytuba.store/api/health >/dev/null
curl -fsS --max-time 10 https://admin.eclatbytuba.store/login >/dev/null
[[ $(curl -fsS --max-time 10 https://eclatbytuba.store/api/settings | python3 -c 'import json,sys; print(str(json.load(sys.stdin)["payments"]["cod"]["enabled"]).lower())') == false ]] || { echo 'Checkout already enabled or unexpected settings'; exit 1; }
stock=$(runuser -u postgres -- psql -XAt -v ON_ERROR_STOP=1 -d eclatbytuba -c 'SELECT coalesce(sum(p.inventory),0)+(SELECT coalesce(sum(v.inventory),0) FROM product_variants v JOIN products x ON x.id=v."productId" WHERE x."isActive" AND v."isActive") FROM products p WHERE p."isActive" AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v."productId"=p.id)')
[[ "$stock" =~ ^[0-9]+$ && "$stock" -gt 0 ]] || { echo 'No available inventory'; exit 1; }
echo "Available units: $stock"
systemd-run --wait --collect --pipe --property=User=eclat --property=EnvironmentFile=/etc/eclatbytuba/email.env --property=WorkingDirectory="$release/packages/db" "$nodebin" node_modules/tsx/dist/cli.mjs src/email-smoke.ts
read -r -p 'Confirm both TEST emails actually received, product prices/stock and delivery terms reviewed. Type ENABLE-COD: ' answer
[[ "$answer" == ENABLE-COD ]] || { echo 'Checkout unchanged'; exit 1; }
backup=$(mktemp -d /root/eclat-cod.XXXXXX)
cp -p /etc/eclatbytuba/web.env "$backup/web.env"
timer=0
systemctl is-enabled --quiet eclat-email.timer && timer=1 || true
rollback(){ trap - ERR; cp -p "$backup/web.env" /etc/eclatbytuba/web.env; systemctl restart eclat-web.service || true; if (( !timer )); then systemctl disable --now eclat-email.timer || true; fi; echo 'Activation failed, prior web configuration restored.'; exit 1; }
trap rollback ERR
systemctl enable --now eclat-email.timer
python3 - <<'PY'
import os,pathlib,re,tempfile
p=pathlib.Path("/etc/eclatbytuba/web.env")
s=p.read_text()
pat=r"(?m)^COD_CHECKOUT_ENABLED=.*$"
if len(re.findall(pat,s))!=1:raise SystemExit("Expected one checkout flag")
fd,tmp=tempfile.mkstemp(dir=p.parent,prefix=".web-")
try:
    with os.fdopen(fd,"w") as f:
        f.write(re.sub(pat,"COD_CHECKOUT_ENABLED=true",s));f.flush();os.fsync(f.fileno())
    os.chmod(tmp,0o600);os.replace(tmp,p)
finally:
    if os.path.exists(tmp):os.unlink(tmp)
PY
systemctl restart eclat-web.service
ready=0
for i in {1..30}; do
 if curl -fsS --max-time 3 https://eclatbytuba.store/api/settings | python3 -c 'import json,sys; assert json.load(sys.stdin)["payments"]["cod"]["enabled"] is True' 2>/dev/null; then ready=1; break; fi
 sleep 2
done
[[ "$ready" == 1 ]]
trap - ERR
echo 'COD enabled and email timer active. Place one controlled owner order; confirm DB order and both actual inbox deliveries. Indexing unchanged.'

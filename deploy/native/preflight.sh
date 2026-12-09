#!/usr/bin/env bash
# Read-only launch checks; no changes, no secret values printed.
set -u
[[ $EUID == 0 ]] || { echo 'Run as root'; exit 1; }
fail=0
check(){ local name=$1; shift; if "$@" >/dev/null 2>&1; then echo "PASS $name"; else echo "FAIL $name"; fail=1; fi; }
check supported-node bash -c 'pid=$(systemctl show -p MainPID --value eclat-web); test "$pid" -gt 0 && bin=$(readlink -f /proc/"$pid"/exe) && [[ "$bin" == /opt/eclatbytuba/runtime/*/bin/node ]] && [[ $("$bin" -p "process.versions.node.split(\".\")[0]") == 22 ]]'
check supported-next bash -c 'cd /opt/eclatbytuba/current/apps/web && node -e "const v=require(\"next/package.json\").version;process.exit(v===\"15.5.29\"||Number(v.split(\".\")[0])===16?0:1)"'
check web-service systemctl is-active --quiet eclat-web
check admin-service systemctl is-active --quiet eclat-admin
check storefront-https curl -fsS --max-time 10 https://eclatbytuba.store/api/health
check admin-https curl -fsS --max-time 10 https://admin.eclatbytuba.store/login
check nginx nginx -t
check cert-expiry openssl x509 -checkend 604800 -noout -in /etc/letsencrypt/live/eclatbytuba.store/fullchain.pem
for f in web admin email; do check "root-only-$f-env" bash -c '[[ -f "$1" && ! -L "$1" && $(stat -c "%u:%a" "$1") == 0:600 ]]' _ "/etc/eclatbytuba/$f.env"; done
check admin-unauthenticated bash -c '[[ $(curl -sS --max-time 10 -o /dev/null -w "%{http_code}" https://admin.eclatbytuba.store/api/settings) == 401 ]]'
check db-connected runuser -u postgres -- psql -XAt -v ON_ERROR_STOP=1 -d eclatbytuba -c 'SELECT 1'
check email-timer systemctl is-active --quiet eclat-email.timer
check local-media test -d /srv/eclatbytuba/media/public/catalog
check indexable bash -c 'h=$(curl -fsSI --max-time 10 https://eclatbytuba.store/) && ! grep -qi "^x-robots-tag:.*noindex" <<<"$h"'
echo "Active release: $(readlink -f /opt/eclatbytuba/current 2>/dev/null || echo missing)"
echo "Free disk: $(df -h /opt/eclatbytuba | tail -1 | awk '{print $4}')"
echo 'Manual acceptance still required: actual product photo/stock, real customer and merchant inbox receipt, backup restore, supported runtime, checkout and Search Console.'
exit "$fail"

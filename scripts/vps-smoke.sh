#!/usr/bin/env bash
set -euo pipefail
# Only synthetic CI configuration. Never run this with real production credentials.
[[ "${CI:-}" == true ]] || exit 1
cd "$(dirname "$0")/.."
d=(docker compose --project-name eclatbytuba --env-file .env.vps.local -f compose.vps.yml)
trap '"${d[@]}" down --remove-orphans' EXIT
for i in {1..45}; do
  if curl -fsS http://127.0.0.1:3300/api/health >/dev/null && curl -fsS http://127.0.0.1:3301/login >/dev/null; then break; fi
  sleep 2
done
curl -fsS http://127.0.0.1:3300/api/health >/dev/null
curl -fsS http://127.0.0.1:3300/ >/dev/null
python3 scripts/seo-smoke.py http://127.0.0.1:3300
if [[ -n "${ECLAT_BROWSER_MODULE:-}" ]]; then node scripts/mobile-smoke.cjs; fi
test "$(curl -s -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d '{"orderNumber":"bad"}' http://127.0.0.1:3300/api/track)" = 400
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3301/api/settings)" = 401
login=http://127.0.0.1:3301/api/auth/login
payload='{"email":"owner@example.test","password":"isolated-ci-password-long"}'
test "$(curl -s -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -H 'Origin: https://wrong.example' -d "$payload" "$login")" = 403
test "$(curl -s -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -H 'Origin: https://admin.example.test' -d '{"email":"owner@example.test","password":"wrong"}' "$login")" = 401
headers=$(mktemp);trap 'rm -f "$headers"; "${d[@]}" down --remove-orphans' EXIT
curl -fsS -D "$headers" -o /dev/null -H 'Content-Type: application/json' -H 'Origin: https://admin.example.test' -d "$payload" "$login"
grep -qi '^set-cookie:.*HttpOnly' "$headers"
grep -qi '^set-cookie:.*Secure' "$headers"
cookie=$(grep -i '^set-cookie: eclat_session=' "$headers" | cut -d' ' -f2 | cut -d';' -f1 | tr -d '\r')
test -n "$cookie"
curl -fsS -H "Cookie: $cookie" http://127.0.0.1:3301/api/settings >/dev/null
curl -fsS -H "Cookie: $cookie" http://127.0.0.1:3301/orders >/dev/null
curl -fsS -H "Cookie: $cookie" http://127.0.0.1:3301/customers >/dev/null
curl -fsS -H "Cookie: $cookie" http://127.0.0.1:3301/api/content >/dev/null
curl -fsS -H "Cookie: $cookie" http://127.0.0.1:3301/api/categories >/dev/null
curl -fsS -H "Cookie: $cookie" http://127.0.0.1:3301/api/analytics >/dev/null
curl -fsS -H "Cookie: $cookie" "http://127.0.0.1:3301/api/export?kind=products" | grep -q '"slug","name"'
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3301/api/content)" = 401
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3301/api/export?kind=orders)" = 401
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3301/api/orders/not-real)" = 401
test "$(curl -s -o /dev/null -w '%{http_code}' -H "Cookie: $cookie" -H 'Origin: https://wrong.example' -X POST http://127.0.0.1:3301/api/auth/logout)" = 403
python3 scripts/admin-workflow-smoke.py "$cookie"
curl -fsS -H "Cookie: $cookie" -H 'Origin: https://admin.example.test' -X POST http://127.0.0.1:3301/api/auth/logout >/dev/null
"${d[@]}" stop admin
# Isolated runner only: enable COD and test the real browser order path with synthetic data.
"${d[@]}" exec -T db psql -U eclat -d eclat -v ON_ERROR_STOP=1 -c "UPDATE products SET inventory=2 WHERE slug='rhode-lip-tint'"
COD_CHECKOUT_ENABLED=true "${d[@]}" up -d --no-deps --force-recreate web
for i in {1..40}; do curl -fsS http://127.0.0.1:3300/api/health >/dev/null && break; sleep 2; done
if [[ -n "${ECLAT_BROWSER_MODULE:-}" ]]; then
  node scripts/checkout-browser-smoke.cjs
  # Disposable CI database ONLY: exercise the review lifecycle on the real synthetic order.
  NUMBER=$("${d[@]}" exec -T db psql -U eclat -d eclat -XAt -c "SELECT \"orderNumber\" FROM orders WHERE email='checkout@example.test'")
  [[ "$NUMBER" =~ ^EBT-[A-Z0-9-]+$ ]]
  "${d[@]}" exec -T db psql -U eclat -d eclat -v ON_ERROR_STOP=1 -c "UPDATE orders SET status='DELIVERED' WHERE email='checkout@example.test'"
  REVIEW_NUMBER="$NUMBER" python3 - <<'PY'
import json,os,urllib.request,urllib.error
from html.parser import HTMLParser
base="http://127.0.0.1:3300"
def get(path):
    with urllib.request.urlopen(base+path,timeout=30) as r:return r.read().decode()
p=json.loads(get("/api/shopping?slug=rhode-lip-tint"))["product"]
payload={"productId":p["id"],"orderId":os.environ["REVIEW_NUMBER"],"authorEmail":"checkout@example.test","authorName":"CI Reviewer","rating":4,"title":"CI approved review marker","body":"Synthetic review in the isolated test database."}
req=urllib.request.Request(base+"/api/reviews",data=json.dumps(payload).encode(),headers={"Content-Type":"application/json"},method="POST")
with urllib.request.urlopen(req,timeout=30) as r:assert r.status==201
assert "CI approved review marker" not in get("/products/rhode-lip-tint")
try:urllib.request.urlopen(req,timeout=30);raise AssertionError("Duplicate review accepted")
except urllib.error.HTTPError as e:assert e.code==400
PY
  "${d[@]}" exec -T db psql -U eclat -d eclat -v ON_ERROR_STOP=1 -c "UPDATE reviews SET \"isApproved\"=true WHERE \"authorEmail\"='checkout@example.test'"
  python3 - <<'PY'
import json,urllib.request
from html.parser import HTMLParser
class Schema(HTMLParser):
    def __init__(self):super().__init__();self.nodes=[];self.buf=None
    def handle_starttag(self,tag,attrs):
        if tag=="script" and dict(attrs).get("type")=="application/ld+json":self.buf=""
    def handle_data(self,data):
        if self.buf is not None:self.buf+=data
    def handle_endtag(self,tag):
        if tag=="script" and self.buf is not None:
            x=json.loads(self.buf);self.nodes.extend(x.get("@graph",[x]));self.buf=None
with urllib.request.urlopen("http://127.0.0.1:3300/products/rhode-lip-tint",timeout=30) as r:html=r.read().decode()
p=Schema();p.feed(html)
product=next(n for n in p.nodes if n.get("@type")=="Product")
assert product["aggregateRating"]["reviewCount"]==1 and product["aggregateRating"]["ratingValue"]==4
assert product["review"][0]["name"]=="CI approved review marker"
assert "CI approved review marker" in html and "checkout@example.test" not in html
print("Verified review moderation, duplicate prevention, public schema and email privacy passed.")
PY
fi
curl -fsS http://127.0.0.1:3300/api/health >/dev/null
echo "Container staging smoke checks passed"

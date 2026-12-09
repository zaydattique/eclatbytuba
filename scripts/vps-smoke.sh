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
if [[ -n "${ECLAT_BROWSER_MODULE:-}" ]]; then node scripts/checkout-browser-smoke.cjs; fi
curl -fsS http://127.0.0.1:3300/api/health >/dev/null
echo "Container staging smoke checks passed"

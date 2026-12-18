#!/usr/bin/env bash
# Owner-operated equivalent build on a separate Ubuntu 24.04 x86_64 workstation.
# Never build or run synthetic order tests on the live shared VPS.
set -Eeuo pipefail
umask 077
[[ $# == 2 && $1 =~ ^[a-f0-9]{40}$ ]] || { echo "Usage: bash deploy/native/build-local-release.sh FULL_SHA /absolute/new-artifact-directory"; exit 1; }
sha=$1
[[ $EUID != 0 && ! -e /opt/eclatbytuba/current && "$(uname -s)" == Linux && "$(uname -m)" == x86_64 ]] || { echo "Use a separate unprivileged Linux x86_64 build machine, not production."; exit 1; }
[[ "$(node -p 'process.versions.node.split(".")[0]')" == 22 && "$(pnpm --version)" == 9.12.0 ]] || { echo "Node 22 and pnpm 9.12.0 required."; exit 1; }
[[ -z "${DOCKER_HOST:-}" && "$(docker context inspect --format '{{.Endpoints.docker.Host}}')" == unix://* ]] || { echo "Use local Docker only."; exit 1; }
repo=$(git rev-parse --show-toplevel)
[[ "$(git -C "$repo" rev-parse HEAD)" == "$sha" ]] || { echo "Checkout the exact reviewed commit first."; exit 1; }
dest=$(realpath -m "$2")
[[ "$dest" != "$repo" && "$dest" != "$repo/"* && ! -e "$dest" ]] || { echo "Use a new artifact directory outside the checkout."; exit 1; }
work=$(mktemp -d)
db=""; web=""; admin=""
cleanup(){ if [[ -n "$admin" ]]; then kill "$admin" 2>/dev/null || true; wait "$admin" 2>/dev/null || true; fi; if [[ -n "$web" ]]; then kill "$web" 2>/dev/null || true; wait "$web" 2>/dev/null || true; fi; if [[ -n "$db" ]]; then docker rm -f "$db" >/dev/null 2>&1 || true; fi; rm -rf -- "$work"; }
trap cleanup EXIT
[[ $(df --output=avail -B1 "$work" | tail -1) -gt 8589934592 ]] || { echo "Need at least 8 GiB free on build disk."; exit 1; }
[[ $(awk '/MemAvailable:/{print $2}' /proc/meminfo) -ge 3145728 ]] || { echo "Need at least 3 GiB available memory."; exit 1; }
python3 - <<'PY'
import socket
for port in (3300,3301):
    with socket.socket() as s:s.bind(("127.0.0.1",port))
PY
umask 022 # archive contents must be readable by the non-root Eclat service account
mkdir "$work/src"
git -C "$repo" archive "$sha" | tar -xf - -C "$work/src"
cd "$work/src"
unset SMTP_USER SMTP_PASSWORD EMAIL_FROM MERCHANT_ORDER_EMAIL RESEND_API_KEY ADMIN_API_SECRET TURBO_TOKEN TURBO_TEAM NEXT_PUBLIC_META_PIXEL_ID NEXT_PUBLIC_GA_ID GOOGLE_MERCHANT_FEED_ENABLED STORE_DISCOVERY_FEED_ENABLED DISCOVERY_PK_MARKET_APPROVED META_CAPI_TOKEN STORE_SUPPORT_EMAIL
export ECLAT_MEDIA_DIR="$work/media"
mkdir -p "$ECLAT_MEDIA_DIR/uploads" "$ECLAT_MEDIA_DIR/catalog"
export CI=true NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_APP_URL=https://eclatbytuba.store NEXT_PUBLIC_ADMIN_URL=https://admin.eclatbytuba.store
export AUTH_SECRET="$(python3 -c 'import secrets; print(secrets.token_hex(32))')" ADMIN_EMAIL=owner@example.test COD_CHECKOUT_ENABLED=false
export ADMIN_PASSWORD_HASH="$(node -e 'const c=require("node:crypto"),s=c.randomBytes(16); console.log("pbkdf2-sha256$600000$"+s.toString("hex")+"$"+c.pbkdf2Sync("isolated-ci-password-long",s,600000,32,"sha256").toString("hex"))')"
pass=$(python3 -c 'import secrets; print(secrets.token_hex(24))')
db=$(docker run -d --rm -p 127.0.0.1::5432 -e POSTGRES_DB=eclat_test -e POSTGRES_USER=eclat_test -e POSTGRES_PASSWORD="$pass" postgres:16-bookworm)
port=$(docker port "$db" 5432/tcp | sed -n 's/^127\.0\.0\.1:\([0-9]*\)$/\1/p')
[[ "$port" =~ ^[0-9]+$ ]]
export DATABASE_URL="postgresql://eclat_test:$pass@127.0.0.1:$port/eclat_test?schema=public"
unset pass
for i in {1..60}; do docker exec "$db" pg_isready -U eclat_test -d eclat_test >/dev/null && break; sleep 1; done
docker exec "$db" pg_isready -U eclat_test -d eclat_test >/dev/null
pnpm install --frozen-lockfile
pnpm audit --prod --audit-level high --json > "$work/dependency-audit.json" || { python3 scripts/audit-summary.py "$work/dependency-audit.json"; exit 1; }
for script in deploy/native/*.sh; do bash -n "$script"; done
python3 -m compileall -q deploy/native scripts
pnpm --filter @eclat/db exec prisma validate
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm db:seed
pnpm --filter @eclat/db exec tsx ../../scripts/auth-check.ts
pnpm --filter @eclat/db exec tsx ../../scripts/guide-registry-check.ts
pnpm --filter @eclat/db exec tsx ../../scripts/release-revision-check.ts
python3 scripts/release-lock-smoke.py
python3 -m unittest discover -s packages/emails/src -p test_smtp.py
pnpm --filter @eclat/db exec tsx src/marketing.test.ts
pnpm --filter @eclat/db test:checkout
pnpm --filter @eclat/db exec tsc --noEmit
pnpm --filter @eclat/web exec tsc --noEmit
pnpm --filter @eclat/admin exec tsc --noEmit
pnpm lint
pnpm build
# Browser tooling is isolated from the shipped dependency tree.
npm install --prefix "$work/browser" --no-audit --no-fund --no-package-lock playwright@1.56.1
export PLAYWRIGHT_BROWSERS_PATH="$work/browsers"
"$work/browser/node_modules/.bin/playwright" install chromium
export ECLAT_BROWSER_MODULE="$work/browser/node_modules/playwright"
start_web(){
  (cd apps/web; exec node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3300) > "$work/web.log" 2>&1 &
  web=$!
  for i in {1..45}; do kill -0 "$web"; curl -fsS --max-time 2 http://127.0.0.1:3300/api/health >/dev/null && return; sleep 1; done
  echo "Isolated web failed health check"; exit 1
}
stop_web(){ kill "$web"; wait "$web" || true; web=""; }
start_web
python3 scripts/seo-smoke.py http://127.0.0.1:3300
node scripts/mobile-smoke.cjs
stop_web
export COD_CHECKOUT_ENABLED=true
pnpm --filter @eclat/db exec tsx src/checkout.integration.test.ts
docker exec "$db" psql -U eclat_test -d eclat_test -v ON_ERROR_STOP=1 -c "UPDATE products SET inventory=2 WHERE slug='rhode-lip-tint'"
start_web
node scripts/checkout-browser-smoke.cjs
(cd apps/admin; exec node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3301) > "$work/admin.log" 2>&1 &
admin=$!
for i in {1..45}; do kill -0 "$admin"; curl -fsS --max-time 2 http://127.0.0.1:3301/login >/dev/null && break; sleep 1; done
curl -fsS http://127.0.0.1:3301/login >/dev/null
test "$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3301/api/reviews)" = 401
cookie=$(python3 scripts/local-admin-login.py)
python3 scripts/admin-workflow-smoke.py "$cookie"
ECLAT_GUIDE_WEB_PORT=3300 ECLAT_GUIDE_ADMIN_PORT=3301 python3 scripts/guide-publication-smoke.py
unset cookie
kill "$admin"; wait "$admin" || true; admin=""
stop_web
docker exec "$db" pg_dump -U eclat_test -Fc --no-owner --no-privileges eclat_test > "$work/restore.dump"
docker exec "$db" createdb -U eclat_test eclat_restore_check
docker exec -i "$db" pg_restore -U eclat_test -d eclat_restore_check --exit-on-error --single-transaction --no-owner --no-privileges < "$work/restore.dump"
q='SELECT (SELECT count(*) FROM products),(SELECT count(*) FROM orders),(SELECT count(*) FROM order_items),(SELECT count(*) FROM email_jobs),(SELECT count(*) FROM reviews),(SELECT count(*) FROM review_challenges),(SELECT count(*) FROM _prisma_migrations);'
[[ "$(docker exec "$db" psql -XAt -U eclat_test -d eclat_test -c "$q")" == "$(docker exec "$db" psql -XAt -U eclat_test -d eclat_restore_check -c "$q")" ]]
test -f apps/web/.next/BUILD_ID
test -f apps/admin/.next/BUILD_ID
# Keep temporary database credentials and synthetic admin hash out of the shipped artifact.
python3 - <<'PY'
import os,pathlib
secrets=[os.environ[k].encode() for k in ("DATABASE_URL","AUTH_SECRET","ADMIN_PASSWORD_HASH")]
for app in ("web","admin"):
    for p in (pathlib.Path("apps")/app/".next").rglob("*"):
        if p.is_file() and p.suffix in (".js",".json",".html",".rsc",".txt",".map") and "cache" not in p.parts:
            data=p.read_bytes()
            if any(s in data for s in secrets):raise SystemExit("Synthetic secret in compiled output; abort packaging")
PY
test -f packages/db/node_modules/prisma/build/index.js
test -f packages/db/node_modules/tsx/dist/cli.mjs
install -d -m 0700 "$dest"
tar --exclude='*/.next/cache' --exclude='*/.turbo' --exclude='*.tsbuildinfo' --exclude='*/.env*' --exclude='*/__pycache__' -czf "$dest/eclat-native.tar.gz" apps packages node_modules package.json pnpm-workspace.yaml pnpm-lock.yaml deploy
printf '%s\n' "$sha" > "$dest/COMMIT"
python3 - "$dest" <<'PY'
import pathlib,sys,tarfile
p=pathlib.Path(sys.argv[1])
with tarfile.open(p/"eclat-native.tar.gz") as a:size=sum(m.size for m in a if m.isfile())
(p/"UNPACKED_BYTES").write_text(str(size)+"\n")
PY
cp deploy/native/{bootstrap.py,configure-smtp.py,install-release.sh,upgrade-release.sh,install-node-runtime.sh,README.md} "$dest/"
cp "$work/dependency-audit.json" "$dest/"
cp -r mobile-evidence "$dest/"
printf '%s\n' "Local source build, audit, isolated DB/checkout/review tests, SEO crawl, mobile/browser checkout and restore checks passed for $sha. Admin workflow also checked. Production inbox and field performance acceptance remain required." > "$dest/LOCAL_VERIFICATION.txt"
(cd "$dest"; sha256sum eclat-native.tar.gz COMMIT UNPACKED_BYTES bootstrap.py configure-smtp.py install-release.sh upgrade-release.sh install-node-runtime.sh README.md LOCAL_VERIFICATION.txt dependency-audit.json > SHA256SUMS; sha256sum -c SHA256SUMS)
echo "Owner-built artifact: $dest"
echo "No production deployment performed. Review local evidence and transfer artifact privately."

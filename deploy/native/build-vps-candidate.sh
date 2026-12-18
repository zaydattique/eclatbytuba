#!/usr/bin/env bash
# Internal builder: no production credentials, no live DB or public ports.
set -Eeuo pipefail
[[ $EUID != 0 && $(id -un) == eclat-build && $# == 1 ]] || exit 1
cd "$1"
work="$PWD/.build-work"
umask 077
mkdir "$work" "$work/bin" "$work/home"
export HOME="$work/home" COREPACK_HOME="$work/corepack" PATH="$work/bin:$PATH"
export CI=true NEXT_TELEMETRY_DISABLED=1 ECLAT_LOW_MEMORY_BUILD=1 NODE_OPTIONS=--max-old-space-size=768
export NEXT_PUBLIC_APP_URL=https://eclatbytuba.store NEXT_PUBLIC_ADMIN_URL=https://admin.eclatbytuba.store
export COD_CHECKOUT_ENABLED=false
export AUTH_SECRET="$(python3 -c 'import secrets;print(secrets.token_hex(32))')"
export ADMIN_EMAIL=owner@example.test
export ADMIN_PASSWORD_HASH="$(node -e 'const c=require("node:crypto"),s=c.randomBytes(16);console.log("pbkdf2-sha256$600000$"+s.toString("hex")+"$"+c.pbkdf2Sync("isolated-ci-password-long",s,600000,32,"sha256").toString("hex"))')"
export ECLAT_MEDIA_DIR="$work/media"
mkdir -p "$ECLAT_MEDIA_DIR/uploads" "$ECLAT_MEDIA_DIR/catalog"
pg=/usr/lib/postgresql/16/bin
web=""
admin=""
cleanup(){
  if [[ -n "$admin" ]]; then kill "$admin" 2>/dev/null || true; wait "$admin" 2>/dev/null || true; fi
  if [[ -n "$web" ]]; then kill "$web" 2>/dev/null || true; wait "$web" 2>/dev/null || true; fi
  if [[ -f "$work/db/postmaster.pid" ]]; then "$pg/pg_ctl" -D "$work/db" -m immediate -w stop >/dev/null || true; fi
  rm -rf -- "$work"
}
trap cleanup EXIT
trap 'rc=$?; echo "Candidate failed at script line $LINENO (exit $rc)."; for log in "$work/web.log" "$work/admin.log" "$work/postgres.log"; do [[ ! -f "$log" ]] || tail -n 30 "$log"; done; exit "$rc"' ERR
stage(){ printf "\n== %s ==\n" "$1"; df -h "$PWD"; }
stage "Corepack and dependency setup"
corepack enable --install-directory "$work/bin"
[[ "$(pnpm --version)" == 9.12.0 ]]
umask 022
/usr/bin/python3 -c "from PIL import Image; assert Image.registered_extensions().get(\".webp\") == \"WEBP\""
stage "Install locked dependencies (hardlink, no side-effect cache)"
pnpm install --frozen-lockfile --store-dir "$work/store" --package-import-method=hardlink --side-effects-cache=false --network-concurrency=2 --child-concurrency=1
stage "Production dependency audit"
pnpm audit --prod --audit-level high
python3 scripts/prepare-fonts.py
for script in deploy/native/*.sh; do bash -n "$script"; done
python3 scripts/release-lock-smoke.py
python3 -m compileall -q scripts deploy/native
pass=$(python3 -c 'import secrets;print(secrets.token_hex(24))')
(umask 077; printf '%s\n' "$pass" > "$work/password")
"$pg/initdb" -D "$work/db" --username=eclat_test --auth=scram-sha-256 --pwfile="$work/password" >/dev/null
rm -f "$work/password"
port=$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1]);s.close()')
"$pg/pg_ctl" -D "$work/db" -l "$work/postgres.log" -o "-h 127.0.0.1 -p $port -k $work -c shared_buffers=16MB -c max_connections=20" -w start >/dev/null
PGPASSWORD="$pass" "$pg/createdb" -h 127.0.0.1 -p "$port" -U eclat_test eclat_test
export DATABASE_URL="postgresql://eclat_test:$pass@127.0.0.1:$port/eclat_test?schema=public"
unset pass
pnpm --filter @eclat/db exec prisma validate
pnpm --filter @eclat/db exec prisma generate
# Installed package files are hardlinked into node_modules. Drop only the disposable download store.
rm -rf -- "$work/store"
stage "Database migrations, tests and type checks"
pnpm db:migrate
pnpm db:seed
pnpm db:seed
pnpm --filter @eclat/db exec tsx ../../scripts/auth-check.ts
pnpm --filter @eclat/db exec tsx ../../scripts/merchant-rules-check.ts
pnpm --filter @eclat/db exec tsx ../../scripts/shop-discovery-check.ts
pnpm --filter @eclat/db exec tsx ../../scripts/guide-registry-check.ts
pnpm --filter @eclat/db exec tsx ../../scripts/analytics-privacy-check.ts
/usr/bin/python3 scripts/media-sanitizer-check.py
pnpm --filter @eclat/db exec tsx ../../scripts/shared-rate-limit-check.ts
pnpm --filter @eclat/db exec tsx ../../scripts/shared-rate-limit-check.ts --second-process
python3 -m unittest discover -s packages/emails/src -p test_smtp.py
pnpm --filter @eclat/db exec tsx src/marketing.test.ts
pnpm --filter @eclat/db test:checkout
pnpm --filter @eclat/db exec tsx ../../scripts/release-revision-check.ts
pnpm --filter @eclat/db exec tsc --noEmit
pnpm --filter @eclat/web exec tsc --noEmit
pnpm --filter @eclat/admin exec tsc --noEmit
pnpm exec turbo lint --concurrency=1
stage "Build storefront"
pnpm --filter @eclat/web build
rm -rf -- apps/web/.next/cache
stage "Build admin"
pnpm --filter @eclat/admin build
rm -rf -- apps/admin/.next/cache .turbo
stage "Isolated HTTP acceptance"
# A temporary local listener only, never routed by production Nginx.
(cd apps/web; exec node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 13300) > "$work/web.log" 2>&1 &
web=$!
for i in {1..45}; do
  kill -0 "$web"
  curl -fsS --max-time 2 http://127.0.0.1:13300/api/health >/dev/null && break
  sleep 1
done
curl -fsS http://127.0.0.1:13300/api/health >/dev/null
python3 scripts/seo-smoke.py http://127.0.0.1:13300
(cd apps/admin; exec node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 13301) > "$work/admin.log" 2>&1 &
admin=$!
for i in {1..45}; do kill -0 "$admin"; curl -fsS --max-time 2 http://127.0.0.1:13301/login >/dev/null && break; sleep 1; done
curl -fsS http://127.0.0.1:13301/login >/dev/null
python3 scripts/merchant-batch-smoke.py
python3 scripts/admin-security-smoke.py
python3 scripts/guide-publication-smoke.py
kill "$web"; wait "$web" || true; web=""
kill "$admin"; wait "$admin" || true; admin=""
# Restart only the disposable web server with the synthetic approved offer.
(cd apps/web; export COD_CHECKOUT_ENABLED=true GOOGLE_MERCHANT_FEED_ENABLED=true; exec node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 13300) > "$work/web.log" 2>&1 &
web=$!
for i in {1..45}; do kill -0 "$web"; curl -fsS --max-time 2 http://127.0.0.1:13300/api/health >/dev/null && break; sleep 1; done
curl -fsS http://127.0.0.1:13300/api/health >/dev/null
python3 scripts/merchant-canary-smoke.py
python3 scripts/checkout-recovery-smoke.py
# Optional workstation Chromium gate; never download a browser on the production VPS.
if [[ "${ECLAT_RUN_BROWSER_QA:-0}" == 1 ]]; then python3 scripts/checkout-browser-smoke.py; else echo "Browser QA not run; execute separately on the isolated QA workstation."; fi
kill "$web"; wait "$web" || true; web=""
export COD_CHECKOUT_ENABLED=true
pnpm --filter @eclat/db exec tsx src/checkout.integration.test.ts
python3 - <<'PY'
import os,pathlib
secrets=[os.environ[k].encode() for k in ("DATABASE_URL","AUTH_SECRET","ADMIN_PASSWORD_HASH")]
for app in ("web","admin"):
    for p in (pathlib.Path("apps")/app/".next").rglob("*"):
        if p.is_file() and p.suffix in (".js",".json",".html",".rsc",".txt",".map") and "cache" not in p.parts:
            if any(s in p.read_bytes() for s in secrets):raise SystemExit("Synthetic secret in compiled output")
PY
test -f apps/web/.next/BUILD_ID
test -f apps/admin/.next/BUILD_ID
# Discard caches, not application files or shared production storage.
rm -rf -- apps/web/.next/cache apps/admin/.next/cache .turbo
echo "VPS candidate: build/types and isolated Merchant, checkout, review, admin/RBAC, media, shared-rate, privacy and SEO checks passed. Full browser and live inbox acceptance not run."

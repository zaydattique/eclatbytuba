# Isolated VPS staging and production runbook

This deployment is opt-in. No production DNS or shared VPS configuration is changed by the scripts. Requires Docker Engine + Compose v2, Python 3, existing Nginx, enough free memory/disk, git access and a trusted owner shell. If unavailable, stop and adapt, do not install or upgrade shared services without approval.

## First staging installation (fresh PostgreSQL only)

1. Inspect `docker ps`, `ss -lnt`, `df -h`, existing Nginx vhosts and backups. Ports 3300/3301 must be free; don't kill anything. Checkout the reviewed recovery branch in its own directory. Do not reuse Threezero or Loop3zero directories/databases.
2. Create only dedicated directories: `sudo install -d -m 0755 /srv/eclatbytuba/media/public/catalog /srv/eclatbytuba/media/public/uploads`; `sudo chown 1000:1000 /srv/eclatbytuba/media/public/uploads`; `sudo install -d -m 0700 /srv/eclatbytuba/media/private`. No symlinks to other projects.
3. From the repository run `python3 scripts/bootstrap-vps.py`. Enter owner email, a unique password, merchant and support addresses, verified sender and API key (blank is permitted for staging). File is mode 0600 and git ignored. Keep the credentials in a password manager. Never paste the key/hash in GitHub, chat or a command history.
4. Run `bash deploy/eclatctl stage`. It builds, starts isolated PostgreSQL, applies tracked migrations, seeds catalogue without overwriting records, and starts both apps on loopback. Checkout is disabled by default. Existing databases require separate baseline/backup approval; no volume deletion.
5. Check `bash deploy/eclatctl status` and `curl -fsS http://127.0.0.1:3300/api/health`. The admin needs HTTPS for browser session cookies; use an approved staging hostname and real TLS, or trusted local reverse proxy. Build URL args must match the hostname(s). Rebuild when changing them.
6. Install recovery archive (GitHub Actions artifact), inspect manifest, review photographs. Copy originals and manifest into private directory, WebP files into public/catalog; ensure readable by Nginx, then run the guarded database media import with the manifest mounted read-only: `docker compose --env-file .env.vps.local -f compose.vps.yml run --rm --no-deps -v /srv/eclatbytuba/media/private/recovery.json:/recovery.json:ro web pnpm --filter @eclat/db exec tsx src/apply-recovered-media.ts /recovery.json`. Repeat with `-e APPLY_MEDIA_RECOVERY=true` only after review. Verify every image route and missing Kiko asset. Originals are never publicly served.
7. Nginx examples use the proposed .store and admin subdomain; inspect existing server names and install only with approval, real certificates and `nginx -t`. For staging use separate approved hostnames/certificates. Preserve all existing DNS and mail records. Set DNS only after staging acceptance. Never overwrite shared configuration or run certificate issuance blindly.

## Email configuration (Resend)

Use a verified sending domain, preferably a dedicated sending subdomain if existing mail is already configured. In Resend Domains add the intended domain and copy the exact generated SPF/DKIM records. Preserve apex MX and existing SPF/DKIM/DMARC; do not create duplicate SPF records. Enable sending only, not receiving, unless separately required. Create a sending-access key restricted to the domain. Configure EMAIL_FROM, MERCHANT_ORDER_EMAIL, STORE_SUPPORT_EMAIL and RESEND_API_KEY in .env.vps.local (private). Reply-to uses support address, which must actually receive mail. Sender is not automatically a mailbox.

Run `bash deploy/eclatctl mail-test` to send two clearly synthetic emails to the merchant inbox (does not create a real order). Verify both arrive and verify provider dashboard status. Run `bash deploy/eclatctl mail-start` for continuous outbox processing; `bash deploy/eclatctl mail-status` shows aggregate delivery job status. Recreate email container after config changes. No order success depends on the provider. Never enable live checkout until confirmed inventory, price/shipping, real email receipt, mobile E2E, and independent restart checks are complete.

## Backups and rollback

Back up before every deploy: `bash deploy/eclatctl backup`. Restrict backup directory to owner, encrypt archive offsite, store encryption key separately and restore into a fresh disposable PostgreSQL instance to verify. Never restore over live database without approval. Keep prior Git SHA and image tag (RELEASE_TAG) and deploy with an immutable tag per release. Roll back application image only when schema compatibility is proven; never reset or drop orders. No `down -v`, global Docker prune, shared Nginx overwrites or destructive migrations.

## Explicitly outstanding

Production access, actual email credential setup, DNS/SSL, staging browser tests, provider receipt, verified inventory and shipping, full CMS/Meta CAPI, durable analytics, secure public tracking and restore drill. This is deployment scaffolding, not a claim of live readiness.

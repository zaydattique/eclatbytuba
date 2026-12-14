# Éclat release handoff — 14 December 2026

## Status
Three stacked draft PRs: #6 catalogue/Merchant, #7 storefront/COD, #8 admin/security/release. Source remediation delivered; NOT production accepted. All 100 audit IDs are individually mapped in PHASES_STATUS.md. No live orders, stock, catalogue, Google settings, SMTP or VPS changes performed. Retain existing owner QA order and support email zayd@threezero.agency.

Local checks: 46 Merchant assertions, 27 discovery assertions, 10 checkout unit tests, 17 analytics privacy assertions, 8 media sanitizer tests (108 total). These are isolated checks, not full application acceptance. Full clone was unavailable in the editing environment; pnpm/Postgres and browser validation were not run.

## Owner verification (before merge/deploy)
From existing root checkout /root/eclat-deploy/smtp-source, require clean working tree. Fetch audit-100-phase-3 and check out a local branch tracking origin/audit-100-phase-3 (do not reset local modifications). Verify exact HEAD. Ensure private Node 22/corepack, PostgreSQL 16 tools, /usr/bin/python3 Pillow support, actual available disk space above the 256 MiB emergency reserve and build headroom. The new decoder requires system python3-pil; owner may install the distribution package if missing. Do not install arbitrary pip packages into system Python. Run:
```bash
bash deploy/native/deploy-vps-main.sh --verify-only
```
The fixed 3 GiB admission check is removed: free space is monitored throughout the candidate build, dependencies are hardlinked and disposable download/cache files removed early. If the filesystem approaches the 256 MiB emergency reserve, only the isolated candidate is stopped and cleaned. The separate production backup/switch safety check is unchanged. This performs the isolated build and candidate suite using a disposable DB and synthetic fixtures, does not switch production, and cleans build scratch. It can create the dedicated non-login eclat-build user if absent. It does not exercise real SMTP, browser interactions or backup restore. Review errors; stop on failure. Verify mobile/desktop browser behavior in an isolated environment, not by creating a live purchase. Review dependency/security checks; never bypass failures.

## Security and operations
One additive migration 20261214223000_shared_rate_limits; no existing order/stock/media records rewritten. Both web and admin need a stable >=32-character server-side rate-limit secret (RATE_LIMIT_SECRET, or existing AUTH_SECRET/NEXTAUTH_SECRET/ADMIN_API_SECRET fallback). No credential values in Git or logs. HMAC slots are bounded and may collide; shared TTL counters fail closed on DB outages. Ingress must bind app services to loopback and overwrite X-Real-IP at trusted Nginx; check active vhost and socket bindings before switch. Never trust an arbitrary forwarded header from a directly reachable app. Existing owner sessions lacking a version must log in again. Owner staff mutations require password confirmation. SMTP failure and unknown outcome remain distinct; never blindly resend an ambiguous delivery. Privacy tests do not prove third-party script delivery or consent compliance in production.

## Owner release after acceptance
Review and merge stacked PRs in order (6, 7, 8), ensuring all changes land and reviewing any conflicts; avoid blindly merging stale PR #2. Fetch/pull clean main and rerun verification on exact merged SHA. Only after isolated acceptance and explicit owner approval for the additive migration:
```bash
bash deploy/native/deploy-vps-main.sh --apply-additive
```
The release command checks index headers, backups, restore verification, build, migration allowlist and health. Previous release is retained; automatic rollback on switch/health/indexing failure restores previous app and service units, not a destructive DB restore. Additive schema remains if rollback is needed. If final live crawl fails, stop and inspect active SHA and logs; do not assume rollback occurred. Do not manually restore an old DB over new orders.

## Owner evidence after deploy
Check public indexing/header and admin noindex, exact live release SHA, mobile/desktop storefront and admin workflows, real inbox delivery through existing transport with explicit permission, Meta/GA4 with consent and actual event diagnostics. Verify KIKO six exact shade photos + parent, all missing product identity/pack evidence, real delivery/return policies, stock reconciliation and Pakistan Merchant target. Use Bulk Merchant Review with genuine evidence only. Run catalogue-readiness.py --require-all and merchant-feed-check.py --verify-images --verify-gallery --require-all with read-only DB credentials and Pillow. Only fetch Google source after nonempty eligible XML and exact offer reconciliation; no fake identifiers, approvals or listings. No production-ready or Google-approved claim before these checks.

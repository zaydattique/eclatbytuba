# Phase Status — Éclat by Tuba

**Theme:** Soft Gloss Pastel (LOCKED) · **Font:** Plus Jakarta Sans ONLY (LOCKED)

| Phase | Name | Status |
|-------|------|--------|
| 0–7 | Foundation → SEO/AEO/PWA | ✅ |
| 8 | Import 67 Products + Content + Launch | ✅ |
| **9** | **Security Hardening** | ✅ |
| 10 | Data & Storage Foundation | ⬜ |
| 11 | Production Observability & Quality | ⬜ |
| 12 | Payments, Trust & Operations | ⬜ |
| 13 | UX Scale & Polish | ⬜ |

## Phase 9 — Security Hardening ✅

- [x] Harden auth: no production fallback JWT secret; no production demo password defaults
- [x] `requireAdminSession` + `requireAdminApiSecret` helpers
- [x] Admin mutations on **admin app** same-origin APIs (orders, settings, upload, products, reviews, analytics)
- [x] Public web APIs locked (no open order list/update, settings secrets, upload, product mutate, admin reviews)
- [x] Admin middleware returns JSON 401 for API routes
- [x] Login rate limiting (5 / 15 min)
- [x] Remove demo credentials from login UI
- [x] Update `.env.example`
- [ ] Owner: set strong `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` on deploy
- [ ] Owner: verify admin flows after deploy (login → settings save → order status → upload)

## Phase 0 baseline (repo audit) — 2026-10-08

- [x] Production refuses silent in-memory catalog/orders (`useDb` hard-fail without remote `DATABASE_URL`)
- [x] `packages/db/src/seed.ts` added (`pnpm db:seed` was broken — script pointed at missing file)
- [x] `@eclat/auth` added to `apps/web` dependencies (web APIs already imported it)
- [x] README / `.env.example` aligned with production requirements (no demo password as primary docs)
- [ ] **CRITICAL:** ensure `packages/db/src/data.ts` on main is the full data layer (not a placeholder)
- [ ] pnpm-lock.yaml still missing in repo — run `pnpm install` and commit lockfile
- [ ] Settings + analytics stores remain process-memory (deferred to Phase 10)

## Phase 10 — Data & Storage Foundation

- Postgres as primary path for all environments that matter (dev may still use mem with `ALLOW_IN_MEMORY=1`)
- Object storage for uploads (R2/S3/Cloudflare Images)
- Durable rate limiting (Redis or Upstash)
- Settings/orders/analytics durable when DB live
- Wire Prisma `Setting` model for admin settings persistence

## Phase 11 — Production Observability & Quality

- Error monitoring (Sentry or equivalent)
- Structured logging
- Critical path TypeScript `any` cleanup
- Smoke / e2e tests for checkout + admin auth
- Pagination on admin lists
- Loading / empty / error states

## Phase 12 — Payments, Trust & Operations

- Real JazzCash / EasyPaisa / custom gateway adapters + webhooks
- Review ownership verification (email + orderId must match paid order)
- Order lifecycle / tracking UX improvements

## Phase 13 — UX Scale & Polish

- Accessibility pass
- Customer order-tracking portal basics
- Performance (caching, image pipeline)
- Dead code / residual deprecated lists cleanup
- Feature flags / background jobs as needed

## Owner-side

| Item | Status |
|------|--------|
| Real Postgres `DATABASE_URL` | 🟠 Owner sets on deploy |
| Live JazzCash/EasyPaisa credentials | 🟠 When merchant ready |
| Vercel domain + GSC | 🟠 Owner deploy |
| Strong secrets in production env | 🟠 **Required for Phase 9** |

## 2026-12-08 launch override
Prior marks are historical, not current verified acceptance. P0 recovery in progress. 68 products, 8 categories, 67 unique CDN URLs, 66 products with stock 25. Verify existing stock; new imports start at zero. Transactional COD and outbox schema implemented in source; migration, build, worker, UI tests pending. Checkout closed by default. No DNS or production changes.

P0 follow-up: outbox worker, templates, helper tests and shade seed/selection source added. Schedule worker on VPS after verifying email config. No live provider or browser tests yet. Stock still unverified; checkout stays disabled.

Media: recovery script + manifest application implemented; local CDN DNS failure means zero confirmed downloads. Kiko has no saved images. First visual homepage pass implemented, not browser verified. No private birthday content copied.

Evidence (run 48037235474): 7/7 helper tests pass; isolated PostgreSQL integration passes including concurrent same-key replay, manipulated amounts, invalid addresses, stock races and variant reservation. All 67 archived image URLs downloaded/decoded and optimized; Kiko only missing source. Install and Prisma generation pass. Type/build failed on auth Next type import; fix committed, rerun pending. Lock and migration generated as artifacts, not yet committed. No live verification.

### 2026-12-08 — P0 verification evidence
- CI run 48037609797: install, Prisma, isolated PostgreSQL seed, 7 checkout unit tests, database integration tests, types, lint and production build passed; media recovery 67/67 URLs (originals plus WebP, Kiko has no archived source).
- Committed CI-generated pnpm lock and initial PostgreSQL migration; switched CI to frozen install and migrate deploy. New migration-path verification pending. Fresh database only; existing databases require inspected baseline, backup and explicit approval.
- Not production-ready: no browser E2E, VPS deployment, live email, verified inventory, full CMS, durable settings/analytics or Meta CAPI verification. Checkout remains disabled by default.

Owner login: secure bootstrap and admin UI changes committed, CI verification pending; actual owner credentials must be created on VPS.

### VPS deployment progress
Owner hash/auth/session helper tests and existing CI passed (48039487317). Added Compose deployment, persistent media, HTTPS/Nginx examples, real Resend smoke test and container smoke job. VPS access, SSL, live mail and stock remain outstanding. No production changes.

Admin catalogue edit and variant inventory controls added; real stock entry and browser validation pending. Admin fulfilment transitions, COD receipt and email queue display added; CI pending.

Native VPS deployment replaces Docker as preferred route for current small VPS. CI native archive, native units and isolated bootstrap added; staging pending disk headroom, confirmed domains and successful tests.

Owner directed SpaceMail SMTP rather than Resend. Code and private config migration committed, real SMTP connection/receipt and new native package pending verification.

SMTP CI checkout/container tests passed; native build failed on remote font fetch. Local font preparation fix committed, deployment remains pending new native CI.

New brand integration committed; external ZIP installation and native CI verification pending. Owner requested COD enablement, but verified stock and SMTP receipt remain preconditions. No fabricated inventory or orders.

SVG-led visual repair committed; CI and live mobile/desktop checks pending. Core Web Vitals field data, real product photos, SMTP and checkout activation remain unverified. No score/ranking guarantee.

Phase 1 release repair committed. Prior CI failed on unescaped apostrophe; new CI not yet verified. VPS currently initial deployed release; upgrade must retain previous release and existing DB. Verified stock and real mail remain launch gates.

Mobile shopping and priority guide enhancements committed, pending CI and device testing. Wishlist is local-device only, no account syncing. Location-specific pages remain to be researched and written with distinct useful content.

Phase 3 implementation committed. Product SEO and city-page build/checkouts passed in runs 48160203064 and 48160484434 respectively; final feed/crawl CI pending. No claims of search indexing, merchant acceptance or agentic checkout. External discovery feed remains gated by owner-approved product identity and real photos. Production not modified.

Verification evidence: run 48160973314 all four jobs passed including HTTP crawl. New changes: official WhatsApp and no missing email banner dependency, guest tracking (order number + matching email/phone, POST and rate limit), four-width browser smoke added, full 68-item editorial and category repair, budget and shade guides, gated Pakistan discovery export. Phase 4 started with database-backed paginated order filters, customer order groups and printable packing slips. New CI and actual production receipt/browser performance not yet confirmed. Main merge/deployment deferred by owner.

Phase 4 current acceptance: collection editor, variant photos, content, reviews, orders, customers, CSV export, activity and durable analytics implemented. CI evidence: 48164718932, 48164968504, 48165438795 all four jobs passed. Latest Meta Purchase outbox, SEO override and migration changes pending test. Not complete: staff/RBAC beyond bootstrap owner, discount engine, CSV import/bulk edits, full media library lifecycle, full policy/navigation content editor, status emails, returns/refunds, all-event CAPI, Meta catalogue and external search/ads analytics. Do not mark phase complete until tested. Production unchanged, no intermediate deploy. Search Console only after final indexable release.

Commercial intent revision: prior 2e6e2b2 all four CI jobs passed (48166515219). New purchase-focused collection metadata, visible delivered totals, crawlable shade links, shopping-first city pages and two curated commercial guides committed in 9c8738d. Google Merchant XML feed prepared; gated by approved product identity and live checkout. Latest CI and production acceptance pending. No external submission or new deployment.

Phase 5 started. Phase 4 baseline 253911e: all four CI jobs passed (48170660558). Includes staff RBAC, discounts, bulk CSV, return reconciliation, status mail and seven Meta event types. Still missing partial returns, media archival, complete policy editor and verified live integrations. New private backup/restore/preflight scripts and admin security headers pending CI and actual VPS drill. Current Node 20 and Next 14 unsupported; final production acceptance blocked on supported runtime migration, dependency audit and all live acceptance checks.

Phase 5 follow-up: CI backup/restore count comparison and opt-in Meta private configuration/worker installer implemented; latest checks pending. No live configuration or activation. Runtime migration and live restore remain required.

Phase 5: production dependency audit failed (48250939555); blocker, not waived. Added detailed audit summary and Lighthouse lab reporting for priority commercial pages. Latest reports pending. No new public deployment.

Actual owner VPS backup and isolated restoration passed (68 products, no orders, no media files). Source pulled to ac4e4e0; live release remains 4d45220. Stock owner confirmation now complete: 20 per simple product and per shade. Guarded initialization prepared; actual application pending owner command. Dependency audit still failed on run 48251330463; other four jobs passed. No deployment performed.

Stock initialization successfully applied by owner (COMMIT, 1,460 units). Main merged. Live VPS remains old release until security/runtime fixes and deployment. Preview screenshot artifact available from 48251330463; no claim of live design changes.

Owner-requested visual correction committed directly to main and synced recovery branch: SVG-only homepage, compact cards, expanded navigation, actual brand assets, compact product details and separate validated address fields. New CI pending. Old live release still active; COD must not be activated before secure release and real checkout/email validation.

Phase 5 dependency remediation: isolated lock resolution audit passed (48257269111, zero findings). Next 15.5.29 maintenance support is temporary through Jan 31 2027. Full frozen-lockfile CI, actual secure artifact, Node patch verification and production checkout/mail test remain required. Production stock not touched.


### 2026-12-09 — production and visual follow-up
- Owner logs confirm deployment of 97477fb and successful COD activation (SMTP acceptance of both test messages, owner confirmation prompt completed); 1,460 available units before activation. Real owner order, actual inbox receipts, fulfilment/tracking and inventory reconciliation not yet evidenced.
- Owner screenshots reject previous visual acceptance: navigation pushed content, oversized logo/spacing and no bag/favourites drawer. Follow-up commits implement sticky overlay navigation, transparent wordmark, collection hero interaction, compact detail/checkout/footer, quantity and shade controls, and installer permission repair. New CI and live acceptance pending.
- Do not describe storefront as fully production-ready until verified live order, stock, email, accessibility and design acceptance. Marketing credentials and provider diagnostics remain outstanding.


### Owner-confirmed search and performance follow-up
Main contains catalogue-specific content, eight collection advice sections, twelve earlier new buying guides plus four occasion-specific Makeup Deals guides. Store entity/social links, delivery and metadata updated. Owner's 3G Lighthouse baseline 26 performance/69 SEO identified external image oversizing and HTTP noindex. Source optimisations and scoped indexing script added. Indexing permission granted, actual VPS header change not yet evidenced. Final CI, actual mobile performance, physical product photos, exact deal contents, controlled COD order, real email receipt, search metrics and earned links outstanding. No claim of first-page ranking or 100% readiness.


### Conversion and quantitative research
Source improvements committed for quick shop, saved items purchase, dynamic catalogue mood finder, product sharing, complementary suggestions, search and stock/delivered-budget filters, quote-gated compact checkout. Existing d38e578 CI passed; subsequent d5e50a4 CI failed on Look Finder JSX lint, fixed in db64f44. Latest checkout/browser regression and native artifact gate pending. Numerical research and competitor mapping recorded in SEO_RESEARCH_PAKISTAN.md; earned authority, physical item details and real live performance still outstanding. Do not mark subjective UX 95% or measured conversion as achieved without evidence.


### December 10 conversion verification and retention
CI run 48386123988 at b311b2c: dependency audit, build-and-checkout, catalogue media recovery and container smoke passed. SEO crawl 122 pages, 73 catalogue entries; mobile checks four widths and ten routes; synthetic browser COD committed. Isolated Lighthouse mobile performance home 82, Rhode 98, Kiko 100, Everyday Glam 95, lip gloss collection 98; desktop performance and SEO 100 across the respective ten reports. Mobile home TBT 751 ms. Product accessibility 96, collection 98, home 100. These are not production results. Subsequent changes: compact mobile hero, fewer initial collection cards, dynamic admin featured products, local recently viewed, shareable wishlists/moods, on-demand quick purchase module and contrast improvements; synthetic admin product and shared URL indexing tests. Final CI, live acceptance, actual orders/emails, physical product edits and earned editorial links pending.


### 2026-12-10 — P0/P1 readiness follow-up
Verified baseline 214d476, run 48419848605: all five jobs passed; 122 sitemap pages; 73 catalogue entries; four viewport widths and ten routes. Mobile lab performance home 72, Rhode 97, Kiko 100, Everyday 97, lip-gloss 98; desktop 100, SEO 100 on five sampled pages. Homepage TBT 1510.5 ms. Targets: mobile homepage ≥95 lab score with ≥90 release-floor goal, no removal of open collection cards; crawl eligibility all public URLs; complete factual product answers; earned authority and actual Google/AI evidence separately. New source changes: SSR homepage cards and single interaction controller; compact consent; actual catalogue-derived price range, availability and option FAQ; stable product entity IDs; conservative HTTPS and baseline CSP; read-only production crawl. Fresh CI pending. No production deployment claimed; actual merchant stock/photos, owner COD order/email receipt, live crawl, field vitals, GSC index coverage, AI citation baseline and earned backlinks remain open. No claim of a 95% Google ranking likelihood.

### 2026-12-12 — indexing and Pakistan delivery preflight
Owner submitted both sitemaps; last supplied production robots.txt allowed public paths for Googlebot, Bingbot and OAI-SearchBot. Added permanent lip and face Shopify redirects to relevant existing collections, direct priority-product links in the collections hub, variant-aware collection prices/stock, all six city links in HTML sitemap, province-specific delivery estimates and city WebPage/Breadcrumb structured data. No new duplicate location or product URLs. Expanded CI crawl and read-only production audit to assert priority sitemap inclusion, robots access, no public HTTP noindex, canonical paths, image sitemap consistency (production), city context and exact redirect destinations. Latest CI and post-deploy production audit pending; actual Google index coverage and ranking remain external outcomes.

### 2026-12-12 — GSC export remediation and release recovery
Previous 2c87631 run 48993001425 failed the container SEO test at Python robotparser private API rule: broad Allow: / first-match incompatibility; build/checkout, dependency and media jobs passed; native artifact skipped. Removed redundant allow-all directive (unmatched public paths allowed by default). Added centralized offer shipping and seven-day return policy, approved brand/per-variant GTIN/MPN markup, real approved review HTML/schema and generic review API error, CMS photo/identity diagnostics, GSC-led title refinements, offer-policy crawl tests and disposable review moderation test. Kiko images, production catalogue and stock not modified. Fresh CI and actual Google validation pending. Handling duration and return fee/method not independently documented; do not invent them. Global identifier warnings remain until owner confirms real product identity; zero-review warnings may legitimately persist. Merchant image report lacks item URLs; six missing images cannot all be definitively attributed to Kiko. Owner will manage Kiko images. No production deployment performed.

### 2026-12-13 — email-verified reviews and Actions quota
Last pre-review run 49012520127: build/checkout, dependency audit, media recovery, 122-page SEO crawl and mobile browser checks passed. Container smoke stopped with curl exit 23 after mobile checks; replaced early-closing CSV grep pipe with full response capture. Native release skipped. Owner reports Actions quota exhausted. Implemented product-local email verification, delivered-order matching, durable challenge queue, single-use hashed code, expiry/attempt limits, real SMTP worker delivery, automatic delivered email product review links, public zero-review state and management attribution, privacy disclosure, owner moderation audit/status filters and queue diagnostics. Added migration 20261213000000_review_challenges and isolated integration/regression cases. Added separate-machine local native release script. New code, migration and tests not executed end to end; no production deployment performed. Kiko photos and actual identifier data remain owner CMS tasks. Live review email and order verification, GSC validation, production crawl, marketing integrations and real conversion/AI/ranking evidence are open. P0/P1 not marked complete without evidence.

### 2026-12-13 — consolidated release handoff
Compared all known branches and open PRs. PR #2 (October Phase 10 storage) is divergent, 5 ahead/307 behind reviewed main and proposes obsolete optional S3/Redis/demo storage logic; not merged to avoid regression. Three historical recovery/security branches have no unique commits; older UX branch is divergent but main has later versions of its storefront work. Fixed local artifact permissions, admin test order and configured origin, included authenticated CMS workflow and synthetic photo/identity approval regression, private compilation secret scan and evidence checksums. Fixed same-origin CMS uploaded image acceptance, approved discovery feed image URL handling, single shade image replacement, parent + shade photo diagnostics, explicit public review DB field selection, review visibility and unauthorized API checks. Added promote-local-release.sh to validate exact main, local artifact and checksums, perform private backup and isolated restore, invoke existing additive migration gate and live read-only crawl. Source changes committed; GitHub Actions quota reported exhausted and execution environment cannot resolve GitHub to clone/install/run full suite. No new end-to-end build, test run or production deployment verified. P0/P1 external acceptance remains open: real review/order email, owner Kiko/identity edits, actual Google indexing/merchant validation, provider analytics, measured performance/conversion and earned links/AI citations. Do not bypass release gates.

### Direct VPS workflow — 2026-12-13
Owner requested one production workflow to avoid duplicate archives and separate workstation transfer. Added deploy-vps-main.sh and its internal bounded sequential builder, optional Next single worker mode and guarded prepared-release promotion. Builds an exact main candidate, temporary separate PostgreSQL cluster, dependency audit, type/lint/build, checkout/review and SEO checks; removes build scratch and avoids tarball creation. Existing private backup/restore and additive migration/rollback gates retained. RAM/swap/disk preflight can refuse on small VPS; no production seed. Scripts committed but not executed on VPS. Full browser/admin workflow acceptance and live inbox/GSC/provider verification remain outstanding. No existing release or backup deleted.

### Merchant recovery — 2026-12-13
Owner-supplied VPS logs: direct deployment failed before build (exit 127), active 55afc2f, merchant feed 404. Source now supports owner-confirmed identifier absence and enables the approved-product feed in native web unit unless explicitly overridden. Post-deploy XML checker counts unique product pages and shade offers versus sitemap, not Google approval. Corrected working-directory instructions and bounded build preflight. New changes not executed; actual Merchant Center source connection, catalogue approvals, fresh live schema and email verification remain pending.

### Catalogue brand and priority update — 2026-12-13
Owner approved title-based brand entry and Kiko white-background main image. 42/68 seed titles mapped; 26 generic titles left without inferred manufacturer. Added direct-data update script (no rebuild needed for metadata/image), private pre-update field snapshot, checksum and live image delivery verification. Merchant feed priority labels implemented in source for premium and makeup deals; next verified deployment required. Actual production catalogue write, photo/identity approval and Merchant import unverified.

### All-product coverage — 2026-12-13
Latest owner-confirmed live 871f48d passed 122/122 technical public checks; empty Merchant feed confirmed. New source adds live database-to-sitemap reconciliation, mobile crawler-user-agent checks, accurate per-offer readiness and priority sorting, group image coverage and deployment report. Review warnings are recommended-property warnings, not evidence of an indexing block. New build and Google inspection pending; no Search Console account connected in OpenSEO. Do not claim all indexed or all Merchant-approved.

### 2026-12-14 — Merchant bulk catalogue readiness
Owner production logs verify release 731bf52, 122/122 public technical crawl checks, 68/68 XML and HTML sitemap product coverage, 42/68 brands backfilled, 73 offers and zero eligible Merchant offers. Implemented approved existing Shopify CDN photo support, batch owner verification page with real metadata-only transaction, audit, version checks, premium/deal priority, genuine unbranded/identifier-absence decisions and sequential isolated regression checks. Source committed, new build not yet run. Merchant import remains blocked until actual owner attestations and identifiers/confirmed absence, accurate licensed images, and Google acceptance. No fabricated values or production edits.


### Merchant final checks — 2026-12-14
Strict offer-ID reconciliation and image response checks implemented; production verification pending. Pakistan Shopping/free-listing target availability must be checked in Merchant Center; no unsupported market substitution. Actual product identity/photo/identifier attestation still required. The CMS bulk workflow on main supersedes the separate candidate CLI workflow.

## 14 December 2026 — 100-point audit acceptance register

**Audit Phase 1: source implementation complete; owner evidence and release acceptance remain open. Phase 2: in progress. Phase 3: not started.**
Current branch audit-100-phase-1. Reproduced in supplied audit is historical evidence, not a new live retest. Pending statuses are explicit because untested work must not be counted as implemented and tested. No production mutations. Local network/DNS prevented cloning; pnpm is unavailable in this environment. Full candidate build, isolated PostgreSQL, browser screenshots, owner/staff role matrix and live release comparison remain open.

| ID | Audit phase | Status / evidence |
|---|---|---|
| 01 | 1 | Needs owner evidence: six distinct KIKO shade photographs, actual packaging and usage rights. Duplicate URLs rejected by API/feed. |
| 02 | 1 | Needs owner evidence: genuine KIKO parent pack photo, distinct from active shade photographs. |
| 03 | 1 | Baseline zero-eligible feed; synthetic nonempty ordinary and multipack canaries added. Live feed cannot be declared ready until owner-approved offers and final build. |
| 04 | 1 | Needs owner action after deploy: fetch source only after live XML returns HTTP 200 and exact offer IDs. |
| 05 | 1 | Needs owner action: remove US target if still configured, verify PK destination eligibility. |
| 06 | 1 | Needs owner evidence: distinguish auto-discovered, submitted, pending and approved Google IDs; no account settings changed. |
| 07 | 1 | Implemented in source: separate blank/rejected/duplicate photo states and parent/shade details. Browser test pending. |
| 08 | 1 | Implemented in source: brand, identifiers and approval counts, CSV missing-evidence export. Browser test pending. |
| 09 | 1 | Shared verified brand rules implemented across feed, JSON and schema; genuine brand evidence still required. |
| 10 | 1 | Shared GTIN/MPN validation implemented; exact actual manufacturer codes/absence still require owner evidence. |
| 11 | 1 | Source emits deliveryTime and return policy; recrawl actual flagged URLs after deploy, do not duplicate schema. |
| 12 | 1 | Needs owner evidence: actual handling range, not an invented dispatch promise. |
| 13 | 1 | Needs owner evidence: actual return method. |
| 14 | 1 | Needs owner evidence: actual return fees and damaged-item rules. |
| 15 | 1 | Legacy Rhode fragment fallback fixed using existing factual four-piece editorial; exact size/shades require owner evidence. |
| 16 | 1 | Public canonical title shared between storefront and bulk review, stored title visible. Provenance needed before rewriting raw data. |
| 17 | 1 | Needs owner evidence: audit actual image match and rights; generated-looking filenames are not proof of a violation. |
| 18 | 1 | Existing permitted photos reusable; CSV requests unresolved evidence only. Physical image verification pending. |
| 19 | 1 | Implemented full decode, MIME, byte and dimension checks using Pillow for feed images and the entire public image sitemap (including held listings). Actual image sweep pending. |
| 20 | 1 | Implemented exact DB/feed/JSON offer-ID reconciliation, per-offer description, link, image, price, availability, brand, identity and pack-attribute comparison. Final live audit pending. |
| 21 | 1 | Implemented shade-specific JSON-LD images, no cross-shade fallback. Isolated crawl regression added. |
| 22 | 1 | Implemented consistent selected-shade description in XML, JSON and schema. Verify actual shade content before approval. |
| 23 | 1 | Implemented structured pack manifest, owner editor, CSV, validation/preview, hold-only transaction, public contents and correct retailer multipack/bundle attributes. Manufacturer sets and assortments do not receive false bundle attributes. Actual pack contents and identifiers remain owner evidence. |
| 24 | 1 | Existing genuine-review policy retained; no fake ratings or schema. Google recrawl pending. |
| 25 | 1 | Needs owner stock reconciliation; no stock changes. Fixture and live availability acceptance pending. |
| 26 | 2 | Implemented catalogue category-chip scope preservation for query, budget, stock, sort, shade, finish and shared selection; browser acceptance pending. |
| 27 | 2 | Implemented matched-offer stock/budget resolution, including parent text enumerating shades; local regression passed. |
| 28 | 2 | Implemented exact shade URI and result label; Quick Shop opens matched shade; pure rule regression passed, browser pending. |
| 29 | 2 | Implemented distinct global and scoped search labels; visual hierarchy acceptance pending. |
| 30 | 2 | Implemented: home header category strip removed; featured products appear before secondary discovery; browser screenshots pending. |
| 31 | 2 | Implemented: legible text wordmark fallback on cream; existing custom logo supported; real render check pending. |
| 32 | 2 | Implemented: hero uses approved actual catalogue photos when available; illustration otherwise, earlier featured cards. Actual owner photo approval remains. |
| 33 | 2 | Implemented reduced card nesting and stronger feature surface; visual acceptance pending. |
| 34 | 2 | Implemented compact gallery, native zoom dialog and larger accessible thumbnail controls; real angle/swatches and browser evidence pending. |
| 35 | 2 | Implemented actual variant name alt and product-view labels; physical angle provenance remains owner evidence. |
| 36 | 2 | Implemented aria-pressed and visible thumbnail focus/selection; browser test pending. |
| 37 | 2 | Implemented explicit missing/failed photo labels in gallery, cards and Quick Shop; live photo repair remains Phase 1 owner evidence. |
| 38 | 2 | Implemented product-scoped selection events, missing-shade parent gallery with explicit warning, no wrong shade cart image; browser regression pending. |
| 39 | 2 | Removed duplicate quick-shop variant price; selected offer price derives from selection and active options. Different-price fixture helper passed; interactive browser test pending. |
| 40 | 2 | Implemented pushState and popstate restoration and native variant links; refresh/share/Back browser acceptance pending. |
| 41 | 2 | Implemented price ranges and From labels on catalogue, collection, home and related product cards; local price-rule regression passed. |
| 42 | 2 | Shared stock/price rules applied to cards, wishlist and recent products; full interaction tests pending. |
| 43 | 2 | Implemented product name as Quick Shop dialog heading and removed duplicate variant price; focus/browser check pending. |
| 44 | 2 | Implemented real product links for Quick Shop on home and catalogue, enhanced only on click after hydration; browser acceptance pending. |
| 45 | 2 | Removed repetitive image alt within named card links; accessibility retest pending. |
| 46 | 2 | Implemented shareable finish/shade filters, name sort and 24-product pages on /products. Finish is based on existing names/tags, not guessed attributes. Browser/SEO crawl pending. |
| 47 | 2 | Implemented product result counts and scope counts. |
| 48 | 2 | One-item delivered budget and bag-level freight distinguished; cart estimates shipping once. No unverified savings claims. |
| 49 | 2 | One dominant quick action, real fallback links, accessible touch controls and shade-preserving cart/share links; keyboard/browser gate pending. |
| 50 | 2 | Owner explicitly confirms public business support email zayd@threezero.agency on 14 Dec. Retain as configurable default; no rebranding or mail transport changes. Inbox proof remains final live check. |
| 51 | 2 | Implemented 7-day unused-return policy link near purchase and short caveat; actual return terms remain owner input. |
| 52 | 2 | Required fields, receipt email help, autofill, current authoritative line amounts and summary implemented. |
| 53 | 2 | Implemented required email receipt explanation and no-account clarity. |
| 54 | 2 | Known city/province mismatch rejected server and browser; address guidance provided. Complete TCS postcode coverage data remains owner evidence; no invented guarantee. |
| 55 | 2 | Implemented province-dependent estimate in checkout summary; courier serviceability needs real evidence. |
| 56 | 2 | Redacted receipt returns actual order item snapshots, quantity, price, discount, shipping, COD and city/province; HTTP smoke committed. |
| 57 | 2 | Order number stored in tab session and prefilled in tracking; copy remains available. Storage-restricted reload caveat. |
| 58 | 2 | All three required tracking fields explicitly labeled, POST authentication retained; HTTP smoke committed. |
| 59 | 2 | Shared deterministic quote token binds offer, quantity, price, discount and shipping. Changed token rejects before inventory writes and returns review breakdown. Pure tests pass; DB/HTTP tests committed. |
| 60 | 2 | Quote and commit use same batched line resolver including legacy shades, disabled variants and stock. Pure tests pass. |
| 61 | 2 | Storage exceptions use memory fallback; recovery accessible even if bag empty. Reload with all storage blocked cannot retain attempt; advise not reordering before contacting support. |
| 62 | 2 | One attempt key retained across benign edits and uncertain retry; server canonical request hash prevents reuse for a different committed payload. Recovery requires original email and phone. |
| 63 | 2 | Uncertain error message, explicit authenticated recovery and same-attempt retry implemented; lost response HTTP fixture committed, not run. |
| 64 | 2 | Implemented abort and identity guard for discount requests plus base-quote abort guard; simulated race/browser integration test pending. |
| 65 | 2 | Batch load product/variant records before resolution and stock writes. Transactional guards retained; integration performance pending. |
| 66 | 2 | Blank tracking edits retain existing value; deliberate updates audit prior/new references. DB test committed. |
| 67 | 2 | COD settlement requires actual reference and records reviewer/time via existing Payment fields and audit; legacy paid records not backfilled. |
| 68 | 2 | Closed unpaid return retains delivered fulfillment with CLOSED_UNPAID return case and FAILED payment; paid refunds retain refund path. DB tests committed. |
| 69 | 2 | PKT explicit in order list, detail, timeline, email job time, packing slip and CSV (UTC retained). Browser/export check pending. |
| 70 | 2 | Isolated database fulfilment, cancellation, restock, paid refund and unpaid closure tests extended; HTTP checkout recovery fixture added. Full suite pending final release. |
| 71 | 3 | Implemented source: dashboard distinguishes net collected COD, booked order value, uncollected COD and awaiting review. Real reconciliation and browser verification pending. |
| 72 | 1 | Owner-only route exists in source; navigation guarded, route regression added. Actual deployed SHA and signed-in live path pending. |
| 73 | 1 | Implemented stable SKU/offer/version evidence CSV, thumbnails, duplicate URL checks, diff preview and explicit apply. Upload files through existing media flow; link authorised URLs. |
| 74 | 1 | Implemented separate evidence CSV and versioned atomic hold-only API, without stock import changes. Isolated API acceptance added. |
| 75 | 1 | Shared rules and separate attestation plus structured pack validation. 46/46 local pure TypeScript assertions passed against hash-verified source/test files. Full app acceptance pending. |
| 76 | 3 | Implemented source: Save & stay reloads fresh versions and Save & return preserves search/readiness filters. Browser and stale-edit fixture pending. |
| 77 | 3 | Product editor sections, top checks and explicit Save & stay; browser pending. |
| 78 | 3 | Media usage library distinguishes stored, external and missing references; browser/DB pending. |
| 79 | 3 | Draft desktop/mobile preview, versioned publish and audited undo; preview approximation, browser acceptance pending. |
| 80 | 3 | Category preview URL, slug lock and audit history implemented; isolated HTTP fixture pending. |
| 81 | 3 | Explicit inventory loading, error and empty states; browser pending. |
| 82 | 3 | Inventory impact preview, grouped active sellable delta and adjustment reason; DB fixture pending. |
| 83 | 3 | Implemented source: fulfilment and payment labels differentiated in list and filters. Browser acceptance pending. |
| 84 | 3 | Readable action summaries, actor names, filtered pagination; browser pending. |
| 85 | 3 | Paginated CSV, PKT date/status filters, counts, no customer PII, formula protection and audit; HTTP fixture pending. |
| 86 | 3 | Discount units, constraints and shipping-exclusive example implemented; browser/DB pending. |
| 87 | 3 | Review lifecycle filtering and empty-state workflow improved; browser pending. |
| 88 | 3 | Isolated CMS/role/media/revocation HTTP acceptance committed; not executed. |
| 89 | 3 | Owner version-backed session checks, audited password-confirmed revoke-all and staff mutation confirmation; HTTP fixture pending. Existing legacy owner sessions must log in again. |
| 90 | 3 | Implemented same-origin logout clears cookie even when expired/revoked; origin validation retained. HTTP fixture pending. |
| 91 | 3 | PostgreSQL atomic TTL limiter with capped hashed slots; migration committed, concurrent/expiry/restart fixture pending. Slot collisions can temporarily share limits. |
| 92 | 3 | Account and IP login limits, redacted security logging, password confirmation for privileged staff operations; no external alert delivery configured. |
| 93 | 3 | Decode and metadata-stripped WebP upload with bounds and canonical media rules. Exact local media tests 8/8 passed; HTTP upload pending. |
| 94 | 3 | New image links restricted to approved catalogue origins, canonical HTTPS upload origin; existing unchanged URLs preserved. HTTP/browser pending. |
| 95 | 3 | Explicit public-indexing versus staging-noindex setup and pre/post-switch HTTPS indexing check; actual headers not verified. |
| 96 | 3 | Loopback/proxy trust requirement documented; actual ingress and rate-limit DB fixture pending. |
| 97 | 3 | Implemented source: quote and tracking return 503 for unexpected temporary failure; invalid input remains 400. Outage fixture pending. |
| 98 | 3 | Email queue counts/age, bounded concurrency and failure classification; provider acceptance distinct from inbox. SMTP/worker end-to-end pending. |
| 99 | 3 | Consent revocation, payload allowlist, server-authoritative purchase and browser dedupe; 17/17 local assertions passed. Meta/GA live verification and owner configuration pending. |
| 100 | 3 | Isolated role/CMS, checkout recovery and backup restore gates committed; full build, browser, live acceptance not executed. |


Owner evidence: six exact KIKO shade front photos and packaging/barcode photos (01, 05, 11, 12, 17, 21), one parent pack shot; verify existing images rather than rephotograph all 68 products; supplier SKU/brand/GTIN/MPN/size/pack/licence records; real dispatch/return method and return fee terms; Pakistan-only Merchant target and existing store-branded support route. No synthetic product records outside fixture. No Google settings modified.


Owner direction: GitHub Actions quota exhausted; do not deploy or depend on Actions for intermediate progress. Local strict TypeScript compile and 26 isolated helper assertions passed against hash-verified merchant.ts source (with a fixed store-origin test stub). Complete app typecheck, DB/API smoke, browser and final VPS isolated acceptance have not run. All deployment stays at the end of the three-phase work.

### Phase 1 source closure — 2026-12-14
- Final local verification: strict TypeScript compilation of the exact merchant helper blob `34427146dcf9fc204f611ab141a4ca12e29b5d89` with fixed HTTPS store-origin stub; exact regression test blob `6fdd600db85ff68dc62a0d572af50c30baf20836` compiled and executed on Node 22.16.0, **46/46 passed**. Both local Git blob hashes matched the fetched repository blobs. No full application build or DB/browser run. Python integration/crawl regressions are committed, not claimed executed.
- Pack manifest persists in existing product metadata; no database migration. The owner editor/CSV never auto-approves. Changes put listings on hold. Pack-like catalogue entries require a manifest for Merchant approval, not for storefront purchasing. Explicit retailer multipack count or bundle flag only where applicable; actual identity must be attested. See Google guidance https://support.google.com/merchants/answer/6324488 and https://support.google.com/merchants/answer/6324449.
- Continue later audit phases from this branch or a reviewed descendant, retaining all release gates. Do not deploy until all phases are reviewed and final isolated build/DB/browser acceptance passes. No change to production or Google account. PR remains draft pending acceptance. Legacy raw titles are preserved; verified owner copy is required before modifying them.
- At final release: run existing isolated candidate checks including two approved Merchant canaries, owner/anonymous route checks and pack evidence transactions. After owner deployment and verified catalogue entry, run `python3 scripts/catalogue-readiness.py --require-all` and `python3 scripts/merchant-feed-check.py --verify-images --verify-gallery --require-all` using a QA Python environment with Pillow and read-only DB access. A zero-eligible feed is a deliberate hold, not a success. Google account and recrawl approval remain separate.


### Phase 2 first checkpoint — 2026-12-14
Created `audit-100-phase-2` from Phase 1 head `22247528`. Local strict TypeScript compile using the repository Product interface stub and exact source blob `d517529b5c574f17669a692f5f028a60eda3bc1e` and test blob `dcbd6c710fb5df3408a8e0a23f8e15bd5101fc11`: **27/27 assertions passed**. Both local Git hashes match fetched blobs. Full Next.js/DB/browser build not run (clone DNS unavailable, pnpm missing); no live deployment, data change or orders. Home/brand redesign, remaining card surfaces, true courier serviceability, transactional quote binding and shared line resolver, safe idempotency recovery, redacted receipts/tracking, fulfilment/COD/refund/PKT work and integrated acceptance remain open. Do not mark Phase 2 complete.

### Phase 2 source handoff — 2026-12-14
- Owner explicitly approved retaining zayd@threezero.agency as store support; configurable default, no SMTP changes. Actual TCS destination data, exact product photography and final inbox proof are external gates.
- Local tests: **27/27 discovery assertions** (source d517529b5c574f17669a692f5f028a60eda3bc1e, test dcbd6c710fb5df3408a8e0a23f8e15bd5101fc11); **10/10 checkout unit tests** (source 84dddf5040f33f5f950b5d488da81943f4398af5, test 2886af710d2e22f2fc1bb02cb0d231323bb297f0). Exact Git blob hashes verified locally, checkout transpiled via TypeScript and executed using Node test runner. Full app typecheck/build, DB/HTTP/browser fixtures not executed. Tests added to final isolated candidate build, no production test orders.
- Owner requested Phase 3 next; source pass handed off with final acceptance explicitly pending, not a release pass. No schema migration required for these Phase 2 changes. Do not deploy or merge pending final verification.

### Phase 3 first checkpoint — 2026-12-14
Branch audit-100-phase-3 starts from exact Phase 2 source handoff 775bc3ed109c011ec07362686adfb94b7034e22b. Initial source improvements: dashboard booked/collected/uncollected COD, explicit order labels, product Save & stay with refreshed concurrency versions and filtered return navigation, same-origin logout cookie clearing, and distinct temporary tracking errors. Phase 3 is in progress, not release-ready; shared abuse controls, owner session revocation, media security, admin workflow and release acceptance remain. No production, SMTP, Google or existing order modifications. No full app or browser verification performed.

### Phase 3 source handoff — 2026-12-14
All 100 audit IDs retain individual statuses above. Phase 3 source remediation delivered; runtime acceptance is not complete. Exact local analytics privacy helper/test blobs `ce90780c41478e9ed595219b80bbe527d8be7191` / `9df9f796a61d7626e77184eea9b7cb7b9503fa9b`: 17/17 assertions. Media sanitizer/test blobs `574d7d7c69745f24cc8a7a5a552ecdc7356f379d` / `281765ff61e0bce2d3a2cb4eaf2586731f713417`: 8/8 local tests; initial absolute memory cap rejected valid formats, corrected to bounded allocation headroom and retested. Combined earlier isolated checks: 108. Full app build, DB/HTTP, backup restore, browser, production and Google acceptance remain pending. Repository clone unavailable in current environment; pnpm/Postgres unavailable. Draft stacked PRs #6–#8 retained. No production writes, new orders, deployment or Google changes. One additive rate-limit migration requires owner approval. See RELEASE_HANDOFF.md.


### 18 December storefront and CMS workstream
Partial draft only: 28-guide registry used by existing guide hub, main XML and HTML sitemap; generic answer-first ordering and catalogue-derived card prices; exact shop-all redirect. Not complete: A navigation/action feedback and before/after traces; B database guide migration and CMS; C completed Pakistan GSC query/page baseline and verified intent review; D asset-dependent PDP improvements; E shared publication query across all surfaces and cache invalidation. Full build, typecheck, lint, DB, HTTP and browser gates not run. Do not merge/promote. No production changes.
### 15 December independent release follow-up
PRs #6–#8 are merged (f555040, same source tree as independently tested 28b06c9). Post-audit candidate includes lock-before-snapshot, guarded core crawl and explicit rollback outcome, separate Merchant result, bounded checkout contention recovery and new isolated concurrency/rollback/restock cases, sparse product edits, inventory search/cursor paging and offer-level evidence diagnostics. Actual code/build/DB/HTTP/browser verification of this candidate is pending; baseline evidence must not be attributed to it. No new migration, production data writes, Google submissions or approval. Merchant remains blocked on actual evidence; 200×200 shared KIKO image is temporary. Preserve CDN, historical migrations, legacy recovery tooling and saveStoreContent until downstream operator dependency is ruled out. See RELEASE_HANDOFF.md.


### 16 December release follow-up (owner Merchant screenshot)
Owner screenshot shows 59 automatically discovered products, zero directly provided products and one not being shown. This supersedes any suggestion that zero custom-feed eligible products means zero Google listings; custom XML eligibility, Google's automatic discovery, and approved/displayed status are separate. Catalogue evidence, CMS content and Merchant Center actions are owner/Dot scope. No change to live approvals or products. Google Customer Reviews public country eligibility (https://support.google.com/merchants/answer/14629803) does not list Pakistan; integration setup UI alone is not proof of eligibility. Keep survey and badge inactive, transmit no checkout PII to Google Customer Reviews until account-specific Pakistan support and agreement are confirmed. Existing delivered-order verified reviews remain unchanged. The current receipt is rendered in checkout; a dedicated secure confirmation route and accurate delivery-date calculation would be prerequisites if eligibility changes. Optional GTIN must be verified. No fabricated ratings. Added deterministic retry exhaustion/replay tests and optional isolated desktop/mobile Quick Shop → COD/response loss → tracking browser regression; exact candidate runtime acceptance remains pending. Do not install Chromium on the shared VPS. No new migrations or dependencies.


### 16 December: exact live release and notification cutover
Web health now includes the actual native process release SHA, derived from its working directory (null outside a native release), without exposing a filesystem path. Native promotion compares the loopback and public health SHA and both service process directories with the verified candidate. Notification timer remains stopped during core acceptance; an undrained old worker prevents the application switch. A timer failure after core acceptance reports a nonzero result with the healthy application retained rather than risking a rollback during email delivery. Added eight pure release revision assertions to the existing isolated runner. No new migrations, external integration activation or production changes. Full frozen install, app builds, DB/HTTP/browser tests and deployment drill of the combined candidate remain mandatory.

### 19 December — Guide CMS integrated local acceptance
#9 merged; #10 candidate completed and locally verified for the publication workflow, migration stability, route feedback implementation and existing product pack presentation. All 28 canonical guide paths retained; no inferred authorship or new guide catalogue. Browser/field performance, verified photo assets and owner editorial revisions remain deferred to post-deploy QA. See HISTORY for exact local evidence; no live or Actions tests.

### Search publication follow-up — source review only
- Source implemented for page drafts, publication history, redirects, product editorial fields and catalogue readiness flags.
- Existing product, guide author, checkout, order and Merchant records remain untouched.
- No schema migration or dependency change in this work.
- Runtime typecheck, build, browser, database, live feed and production verification remain pending with Dot. No Actions or live CMS changes were requested.

### Basket planner
Source implemented. Dot must verify compilation, mobile layout, catalogue changes, cart limits, quote consistency, printing and public indexing before release.

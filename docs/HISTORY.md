# HISTORY.md — Éclat by Tuba

## 2026-12-08 — P0 recovery (not verified)
- Recovered PostgreSQL CRUD without demo fallback. Added transactional server-priced COD, stock decrement, idempotency and two durable email job records.
- Disabled mock payment endpoints, non-COD checkout; added complete address fields and variant ID transport. Seed preserves existing records; new stock starts at zero.
- Checkout closed unless COD_CHECKOUT_ENABLED=true after stock and shipping verification. Rs 250 documented provisional rate.
- Build, migrations, email worker, variant import/UI, media recovery and durable settings/analytics pending. Do not deploy as-is.


---

## 2026-10-08 — Phase 0 repository baseline

**What**
- `useDb()`: production requires remote `DATABASE_URL` (no silent in-memory products/orders)
- Added `packages/db/src/seed.ts` so `pnpm db:seed` works
- Added `@eclat/auth` dependency to `apps/web` (imports were already present)
- Updated `.env.example`, README, PHASES_STATUS for production/dev separation

**Why**
- Phase 0 audit: production must not run on demo/memory data

---

## 2026-09-28 — SEO 100 checklist: max code pass

**What**
- Image sitemap, security headers, en-PK, Organization schema
- Privacy, terms, HTML sitemap, 404 recovery
- Gallery alts + fetchPriority, HowTo helper, collection intros
- `docs/SEO_100_CHECKLIST.md` marks ✅ / 🟠 / ❌ for all 100 items

**Why**
- User asked to execute all 100; code-side done; owner-side listed

---

## 2026-09-28 — SEO/AEO hard upgrade

PDP engine, collections, guides, trust pages, sitemap, footer links.

---

## 2026-09-28 — Pakistan payments polish

COD/bank/JazzCash/EasyPaisa + customGateway; Stripe placeholder.

---

## Prior

Phases 0–8 + catalog 68.

## 2026-12-08 — P0 follow-up (source only)
Added leased Resend email worker, separate customer/merchant templates and retry limits, helper tests, zero-stock shade import and product selection/Buy Now controls. Public review API excludes order IDs and email; inactive product slug endpoint blocked. Added dynamic rendering for live stock/admin, workspace transpilation and provisional .store domain default. No actual delivery, build or browser validation yet.

## 2026-12-08 — media recovery and first boutique visual pass
Reviewed Roma and Minahil source branches for paper layers, hand-drawn motifs, focus/interaction design (no personal content/assets copied). Added original beauty illustration and mobile-first homepage composition within locked palette/font; product cards still use saved product image references and no invented photography. Added offline-safe media recovery script with validation, originals, optimized WebP and per-URL manifest plus guarded DB application. Local DNS blocked CDN download, so actual image recovery and staging visuals remain pending. GitHub workflow added separately for verification.

## 2026-12-08 — first GitHub Actions evidence
Run 48037235474: dependency install, Prisma validate/generate, two catalogue seed passes, seven unit tests and PostgreSQL checkout integration assertions passed. Media job recovered 67/67 source URLs with 135 artifact files (67 originals, 67 WebP, manifest); Kiko has no archived source. Build/type check failed at undeclared next/server import in auth. Removed unnecessary Next type coupling; added app lint dependencies/config and moved Prisma generation to root build. Revalidation required. Media artifact not yet on VPS.

### 2026-12-08 — P0 verification evidence
- CI run 48037609797: install, Prisma, isolated PostgreSQL seed, 7 checkout unit tests, database integration tests, types, lint and production build passed; media recovery 67/67 URLs (originals plus WebP, Kiko has no archived source).
- Committed CI-generated pnpm lock and initial PostgreSQL migration; switched CI to frozen install and migrate deploy. New migration-path verification pending. Fresh database only; existing databases require inspected baseline, backup and explicit approval.
- Not production-ready: no browser E2E, VPS deployment, live email, verified inventory, full CMS, durable settings/analytics or Meta CAPI verification. Checkout remains disabled by default.

## 2026-12-08 — owner login hardening
Owner bootstrap uses PBKDF2 password hash, 12-hour issuer/audience-bound JWT, same-origin mutation protection and mobile admin navigation. Interactive VPS configuration generates private credentials, no passwords committed. Verification pending.

## 2026-12-08 — VPS staging and transactional email configuration
Added isolated Docker Compose services, loopback ports, Nginx examples, health endpoint, persistent media directory, private bootstrap, explicit email smoke test, outbox worker service and local backup command. No VPS changes or real sends performed. Runbook requires verified domain, credentials, inventory and staging acceptance. Docker deployment not yet exercised.

### Verification additions
Run 48039487317 passed owner authentication helper tests and full existing verification. Added CI container staging smoke tests for health, protected order API, login, CSRF, session cookie and storefront independent of stopped admin. Results pending.

## 2026-12-08 — admin fulfilment and email status
Added full delivery/address and item details, outbox acceptance/attempt visibility, allowed state transitions, pre-dispatch cancellation with transactional stock release, and independent actual COD collection reconciliation. Post-dispatch returns remain manual pending return workflow; no false paid state. Added isolated DB assertions. CI pending.

### Admin catalogue fixes
Product edit now uses authenticated same-origin admin API, preserves original slugs, exposes existing shade stocks/prices, validates price/stock inputs and uses optimistic timestamp checks in serializable transactions to avoid overwriting recent reservations. Owner must input verified stock; no mass stock assumptions. Verification pending.

## 2026-12-08 — native VPS adaptation
Owner VPS inspection: 1.9 GiB RAM, 3 GiB free disk, Node 20.20.2, existing PostgreSQL/Nginx and PM2, no Docker. Added CI native release, separate systemd services, one-time owner/DB bootstrap and disk safety check; no production commands executed. Corrected product list TypeScript error (implicit any). Native artifact and deployment still require verification and disk capacity.

## 2026-12-08 — owner-directed SpaceMail SMTP
Switched transactional delivery from Resend to SpaceMail authenticated TLS SMTP, preserved outbox and existing owner/DB configuration, added private reconfiguration tool, checkout inbox/junk guidance, deterministic message IDs and conservative handling of ambiguous SMTP acceptance. CI mocked transport tests; actual mailbox receipt remains required. No marketing/warm-up messages sent.

Native SMTP release failed in external Google font loader after checkout and container CI passed. Added pinned OFL-licensed Plus Jakarta Sans build preparation with exact Git blob verification, local next/font loading, admin noindex and readable public media umask. New CI required.

Owner confirmed eclatbytuba.store and supplied old visual identity. Wired new owner-requested brand pack media paths into header, homepage, icons, Open Graph, and CID embedded order email; added isolated asset installer. Existing asset ZIP must be transferred and installed before public launch. Real email, stock and Core Web Vitals verification pending.

Owner-approved SVG-led storefront repair: removed unavailable external hero/logo, added local code-owned mark, responsive navigation/search, illustrated eight-category directory, smaller product cards, cart/checkout styling, mobile shade controls, shared guide links and sitemap updates. No inventory, prices or order data changed. Production verification pending.

Phase 1: fixed failed homepage ESLint build, added safe same-schema VPS upgrade with health checks and rollback, stock report, explicit checkout state and configurable WhatsApp inquiry (no number guessed). Initial seed deliberately set stock to zero; do not invent inventory. No live data changed.

Owner confirmed 20 units per product. One-time transactional stock initializer prepared; explicit shade counts totaling 20 required for Kiko. Preserved prior upgrade and checkout guards. No live DB changes or deployment, per owner request.

Mobile experience: persistent local favourites, consent-gated wishlist event, card-level cart markers, dismissible animated bag mascot on intentional actions, icon-only cart, two-column compact product grid with reserved square image areas, decorative CSS/SVG background and additional homepage collection rails. Rebuilt Rhode and Kiko guides with catalogue-backed current prices, shade-name reference from brand listings, linked collections and Pakistan delivery. Research: https://baymard.com/research/ecommerce-product-lists ; https://web.dev/articles/cls ; https://kikocosmetics.pk/products/3d-hydra-lipgloss ; https://www.rhodeskin.com/products/peptide-lip-tint-toast-unscented . No invented stock, supplier status or city-specific courier timelines. CI and production checks pending.

Phase 3 SEO: catalogue-backed titles, prices, concise product answers, variant ProductGroup schema, six delivery city pages, lip comparison guide, internal links, query noindex, grouped image sitemap, public machine-readable catalogue and opt-in discovery feed. Sources: https://developers.google.com/search/docs/appearance/structured-data/product-variants ; https://developers.google.com/search/docs/essentials/spam-policies ; https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps ; https://www.kikocosmetics.com/en-gb/p/11131/ ; https://www.rhodeskin.com/products/peptide-lip-tint-ribbon-unscented ; https://developers.openai.com/commerce/specs/file-upload/products . Search results indicate competing Pakistani stores, but no ranking or search-volume claim. City pages are delivery/address guides, not fake branches. Added isolated HTTP SEO crawl to CI; deployment and Search Console submission deferred.

Owner supplied official public WhatsApp +92 328 4824079, requested no intermediate deploy. Added product/cart/checkout/contact/returns/footer/email WhatsApp links, image-independent branded emails, private order tracking, mobile sticky purchase control, 68 individually written catalogue descriptions and 10 category corrections with guarded one-time updater. Started Phase 4 order filters, customer page and packing slips. Competitor search review: https://www.theglammart.com/products/rhode-peptide-lip-tint ; https://ipearl.pk/products/rhode-peptide-lip-tint ; https://www.yellowpink.pk/product/rhode-peptide-lip-tints ; https://allurify.pk/products/rhode-peptide-lip-tint ; https://kikocosmetics.pk/products/3d-hydra-lipgloss ; https://www.theglammart.com/products/kiko-milano-3d-hydra-lipgloss . Official guidance: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide ; https://developers.google.com/search/docs/specialty/ecommerce/help-google-understand-your-ecommerce-site-structure ; https://developers.openai.com/commerce/specs/file-upload/products . No ranking promises, no fake reviews, no unapproved market targeting. All four CI jobs for 6246410 passed; new browser and changes pending CI.

Phase 4 continuation: authenticated collection CRUD (preserved slugs), product category/shade image management, PostgreSQL consented analytics, order value separated from collected COD, five new buying guides, content editor, order-number based review submission, audit timeline, protected CSV exports, safe SMTP retry, consented first/last marketing touch, transactional Meta Purchase outbox, worker and optional systemd timer, product SEO metadata editor. All four jobs passed for commits 87b595c and 38d4e4a and 3137222. New marketing and final migrations/upgrade changes still require CI and live validation. Research: https://kikocosmetics.pk/products/3d-hydra-lipgloss ; https://www.theglammart.com/products/kiko-milano-3d-hydra-lipgloss ; https://allurify.pk/products/rhode-peptide-lip-tint ; https://www.starshop.pk/brand-detail/rhode-in-pakistan.html ; https://developers.google.com/search/docs/fundamentals/ai-optimization-guide ; https://developers.google.com/search/docs/essentials/spam-policies ; https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/v25.0/ . User-facing content excludes internal review flags. Geographic targeting remains based on commercial hypotheses, not measured household income or query volume.

Commercial SEO direction: prioritize shopping terms over informational impressions. Reworked eight collection search appearances, product delivered totals and shade links, city pages with product grid first, two additional budget/combo shopping guides. Added explicit keyword-to-URL map and opt-in Google Merchant XML export. Research: https://kikocosmetics.pk/products/3d-hydra-lipgloss ; https://www.theglammart.com/products/kiko-milano-3d-hydra-lipgloss ; https://allurify.pk/products/rhode-peptide-lip-tint ; https://missbeauty.com.pk/products/6-pcs-lippie-combo-deal-complete-lip-makeup-set ; https://support.google.com/merchants/answer/13693394?hl=en-ca ; https://support.google.com/merchants/answer/7052112 ; https://developers.google.com/search/docs/appearance/structured-data/product-variants . No fake demand metrics or ranking guarantees. Prior run 48166515219 all jobs passed; newest changes pending CI.

Phase 5 start: CI 48170660558 all four jobs passed on 253911e (including Phase 4 marketing changes). Added private PostgreSQL/media backup, isolated restore drill, read-only VPS preflight, admin privacy/cache/frame headers and dependency audit. Native artifacts now require successful container and media checks as well as build. Runtime audit: Next 14.2.35 and Node 20 are unsupported as of Dec 2026; migration to supported Next 16 and isolated supported Node LTS is a production blocker. Sources: https://nextjs.org/support-policy and https://nodejs.org/en/about/previous-releases. No VPS operations performed.

Phase 5: added isolated CI PostgreSQL restore/count comparison, private Meta configuration split between web flags and worker secret, nonactivating marketing unit installer, worker memory limit and documentation. No credentials entered, no real events sent, no live database restore or deployment.

Dependency audit run 48250939555 exited 1 and produced artifact 16257299411. Added high/critical advisory summary and pinned Lighthouse lab reports for home, three priority products and lip-gloss collection in mobile/desktop modes. Scores are synthetic staging evidence, not actual field CWV; no score claim before results. Current dependencies must be resolved before public launch.

Audit evidence 48251151016: 2 low, 14 moderate, 11 high, 3 critical production dependency advisories (Next and PostCSS among high/critical). Applicability varies; do not release until upgrade/audit acceptance. Restore run 48250939555 failed because newer client set transaction_timeout on PostgreSQL 16; corrected CI to run dump/restore via same service container binaries. Preflight now explicitly flags unsupported Node/Next. New CI pending.

Owner supplied VPS logs confirming source fast-forward to ac4e4e0, active release 4d45220, actual backup and isolated restore passed (68 products, zero orders, zero media files); database inventory zero and six Kiko shades at zero. Owner explicitly confirmed 20 units per simple product and per individual shade. Corrected initializer and added guarded PostgreSQL-only one-time initialization compatible with deployed schema. Expected 67 simple SKUs + six shades = 1,460 units; Kiko 120. No production SQL executed by agent. Security audit remains failed; final deployment blocked.

Owner requested main merge for visual review. Main fast-forwarded from f90fe52 to 6a4929a (61 commits, no divergent main changes); PR #3 closed as merged. Owner's VPS SQL output confirms committed 67 simple products and 6 shades, 1,460 total units. No production release switch. Main pushes now trigger CI and browser screenshots; native production archive generation requires all functional and dependency-audit jobs to pass. Prior screenshot artifact 16259486492 from ac4e4e0 is available for visual review, not live deployment.

Owner screenshot confirmed old VPS release still active. On main, refreshed SVG hero and eight collection sections, square 2/3/4/5-column card layout, all-category navbar and track/help links, restored background SVG pattern, compact product accordions and separately validated house/flat and street fields. Removed boutique terminology and internal checkout notices. Optimized actual horizontal logo and favicon from owner-supplied Eclat By Tuba Brand Pack; no raster hero used. Production security gate remains; latest CI and actual live deployment pending. Stock remains untouched.

Phase 5 security remediation: isolated branch phase5-secure-runtime pins Next 15.5.29, React/DOM 19.3.1 and PostCSS 8.5.34 (including transitive PostCSS override); CI generated lock SHA256 30f18c0ec3ef8f2ce0f204e332878ea000d0a693e2b7df9ebedbcd2530c372f6. Resolution audit run 48257269111 passed with zero advisories at all severities. Next 15 maintenance LTS ends 2027-01-31; migrate to Next 16 before then. Async dynamic route params and cookies migrated; isolated Node 22 native runtime installer and artifact integrity checks added. Full locked build and regression pending. No production release switched.


## 2026-12-09 — live COD activation and shopper UX follow-up
Owner VPS logs show 97477fb active, additive migrations succeeded, private Node v22.24.0, 1,460 available units, both synthetic SMTP messages accepted, owner entered ENABLE-COD and public settings check succeeded. Actual controlled production order and actual inbox receipt evidence remain outstanding. Initial install failed CHDIR because release directory inherited umask 077; installer now explicitly creates a traversable root-owned release and checks service user access.

Follow-up source changes: sticky compact header, modal mobile navigation/bag/favourites/search, focus containment and backdrop, transparent vector-style bow wordmark replacing black default asset (custom CMS upload preserved), clickable SVG collection hero, compact product grid and footer, quantity control, shade image switching, generic PDP FAQ removal with matching schema, tighter product details, grouped checkout address fields, server quote display and compact success. Updated browser smoke for drawers, sticky layout and real synthetic COD flow. No new dependencies, no inventory or production configuration changes. CI and live visual acceptance required before deployment. Original ribbon bitmap is retained, not pixel-edited.


## 2026-12-09 — owner-approved terminology, search and speed remediation
Owner confirmed Lahore-based business, social handle eclatbytuba, TCS Monday–Saturday delivery (estimated 1–2 working days in Punjab, 2–4 outside), seven-day unused returns, public indexing permitted before sitemap submission. No invented brand story or public authenticity discussions. Existing product and collection slugs retained. Four additional occasion guides target party makeup deals, wedding/full makeup deals, birthday makeup gifts and engagement makeup gifts. Public competitor spot checks: https://theffectonline.com/collections/deals-upto-rs-3000 ; https://www.ameena.pk/collections/shop-makeup-deals ; https://kaprazaar.com/product/makeup-deal-for-wedding-season ; https://beautygirl.pk/products/best-party-makeup-deal-free-gift ; https://www.reasonable-pk.com/collections/deals . Qualitative evidence, not measured keyword difficulty. Owner will edit photos and itemised deal contents; archived data has 68 products, one missing main photo and 46 filename indicators requiring photo review.
Owner mobile Lighthouse: performance 26, SEO 69, accessibility/best practices 100, FCP 4.9s, LCP 8.8s, TBT 5790ms, CLS .001, SI 13.4s; timeout incomplete. 1.18 MiB approximate image savings and public HTTP noindex identified. Source changes: responsive Shopify CDN images, disable automatic prefetch on product cards/header/home links, compact homepage selections, new transparent SVG wordmark, modern mobile metadata and removal of unnecessary manifest reference. Preserve private noindex and checkout correctness. Indexing helper added; no VPS change executed by assistant. Admin TypeScript errors corrected; exact final CI and live 3G measurements pending. No database reset.


## Shopping conversion and measured keyword follow-up
Quick shop, dynamic mood and budget filters, favourites add-to-bag, complementary recommendations and mobile sharing implemented on main; no dependencies added. Corrected Look Finder JSX lint, search tokenization and cart variant key matching. Checkout now requires a successful server quote; optional delivery fields and discount code collapse; province-based TCS estimate and progress indicator added. Browser smoke extended to cover quick shop and favourites purchase before synthetic COD order. Final CI and actual production usability remain unverified. OpenSEO five seed batches returned 715 rows before deduplication, 15 organic competitor domains for six queries; reported backlink baseline 7 referring domains, spam score 54. See SEO_RESEARCH_PAKISTAN.md for mapping and initial outreach prospects. No outreach sent or links earned.


## 2026-12-10 — returning and sharing shoppers
Verified b311b2c CI build/security/container/checkout, 122-page SEO crawl and four viewport widths. Added shared product selections (no personal or order data), recently viewed with clear control and deferred fetch, dynamic featured products and complementary recommendations. Compact mobile hero, fewer initial product cards and lazy purchase module target home TBT 751ms. Added isolated admin-created catalogue discovery test. No production changes.


## 2026-12-10 — final regression and mobile remediation
756055d isolated reports: all ten accessibility/SEO/best-practices scores 100; desktop performance 100; mobile home 84, Rhode 99, Kiko 100, Everyday 97, lip gloss collection 98. Container regression failed on hard-coded production canonical in staging test (staging URL example.test). Compare shared page canonical to the actual configured /products canonical; retain noindex. Reduced duplicate home cards and deferred below-fold rendering; verified old indexed Shopify eye URLs mapped to /collections/eyes. Added share payload, selection and recent-history browser coverage. Indexing helper additionally checks private route headers; execute only after new release is active. Fresh final CI and live results pending.


## 2026-12-10 — post-launch error and loading experience
Owner output confirms 16059c8 active, health OK and isolated backup restore passed (zero persisted media files). Public indexing helper refused mixed storefront/admin vhost; admin protection must remain. Added compact illustrated 404, generic route/root error boundaries and animated bow status for actual shopping requests only, respecting reduced motion. No forced splash or artificial delay. Added true HTTP 404 regression checks; final CI pending. Existing live release remains unchanged by repository edits.


## 2026-12-10 — open collection previews
Owner screenshot showed header-only collection rows from the earlier homepage optimization. Replaced them with up to four real catalogue products per populated category, available products first, no invented inventory or prices. Mobile shows two cards at a time in a native horizontal rail; tablet and desktop show four columns. Preserved Quick Shop, favourites, square photos and all collection links. Added browser regression assertions for all eight seeded collections. Prior 3409f4d error/loader release passed all CI jobs. This newer homepage revision needs fresh CI and live visual/performance verification; do not deploy the older loader-only package separately.


## 2026-12-10 — phone screenshot follow-up and release access
The owner's Instagram in-app browser showed four squeezed homepage collection cards; replaced percentage auto-columns with a normal two-column wrapping grid below 900 CSS pixels. Added computed column-count and card-width browser assertions. Replaced the favicon used for share previews with a dedicated static 1200×630 PNG route featuring the brand bow, wordmark and makeup illustrations; collections use it and products retain their catalogue image with a branded fallback. Added PNG and OG/Twitter regression checks. The VPS artifact fetcher now accepts a root-owned mode-0600 `/root/eclat-deploy/.github-actions-token` outside the Git checkout and prints download progress. Git credential fallback remains; secrets are never printed. CI and live deployment still require verification.


## 2026-12-10 — P0/P1 performance and answer readiness
Baseline 214d476 fully verified in run 48419848605; mobile homepage performance 72/TBT 1510.5 ms, other sampled mobile pages 97–100, desktop and sampled SEO 100. Replaced per-card client hydration on homepage with server-rendered product links and one delegated controller for Quick Shop, favourites, cart badges and broken-image fallback. Retained two columns below 900px and open collections. Reduced consent overlay size with equally prominent choices. Added catalogue-backed price ranges, delivery totals, availability and current option FAQs to product HTML, plus stable Product entity IDs. Added narrow baseline CSP (base-uri/object-src/frame-ancestors) and one-day HSTS; not a complete script allowlist. Added regression checks and a read-only live readiness crawler. Checked editorial mailbox: two pitches without replies, Pakistani Journal delivery failure; no earned links. GSC disconnected; AI tracker not configured. New changes require CI, live crawl and owner acceptance; do not infer rankings from Lighthouse. No database changes or new dependencies.

## 2026-12-12 — pre-release indexing and Pakistan delivery repair
GSC historical blocked reports preceded the verified public robots update. Legacy /collections/lips and /pages/lips now permanently redirect to /collections/lip-gloss (with links to lip sets and lipstick); /pages/face to /collections/face. Existing eye redirects retained. Collections index features Rhode tint, Rhode peptide set, Kiko and Everyday Glam only if present in catalogue. City pages retain unique address guidance, now show applicable Punjab/non-Punjab delivery estimate and structured city context without inventing branches. Added direct city links to HTML sitemap and strict crawler/canonical/HTTP noindex/redirect regression tests. No stock reset, schema migration or production edit. CI and live checks required before release; Google indexing and first-page ranking not guaranteed.

## 2026-12-12 — Merchant and product snippets follow-up
Inspected all three owner exports dated Dec 12. 93 impressions/0 clicks in last 24h, 66 Pakistan impressions (position 9.8), 82 mobile; product snippets 15 valid, no invalid; merchant listings 14 valid/6 invalid (missing image); noncritical shipping, returns and identifier warnings on 20 items. Added shared shipping/returns schema for all offers (Rs250, national conservative 1–4 working-day estimate, Mon–Sat, seven-day unused return), approved identifiers with valid GTIN checksum, real approved reviews rendered server-side with only public fields and optional review markup, generic API failure message, authenticated admin readiness filters and priority titles. Removed redundant allow-all robots rule to repair failing regression parser without changing public crawl eligibility. Added CI and production assertions plus isolated synthetic approved review test. No catalogue writes or Kiko image generation/upload. Handling time split, return fees, owner identity confirmation, Google validation and fresh CI are outstanding. GSC screenshots/reports are historical, not a live acceptance certificate.

## 2026-12-13 — verified review flow and local release continuity
Owner requested per-product reviews with email verification and Threezero Agency management credit. Replaced manual order-number entry with delivered-order email matching and one-time code, preserving required purchase association and existing legitimate reviews. Added additive review_challenges migration, durable pending/sending/sent/failed/expired/used state, hashed 48-bit code with 15-minute validity, 5-attempt cap, per-email/global/IP issuance limits, atomic redemption and duplicate prevention. Existing private SMTP worker sends codes; delivered order mail links to each purchased product review section. Added zero-review UI, public feedback and legitimate moderation reasons, owner-only diagnostics, moderation audit and public email privacy. No review seeded or fabricated. Fixed prior smoke-test curl/grep early-pipe issue, added synthetic isolated review and checkout assertions, and alternate owner-built artifact workflow with no live DB access. Latest pre-change CI crawl and mobile passed but native skipped after exit 23; no fresh passing build due reported Actions quota. Production release, actual email delivery, Google validation and remaining launch acceptance still pending.

## 2026-12-13 — consolidation and owner-operated release
Reviewed branch divergence and retained current main; did not merge October PR #2's obsolete S3/Redis/demo fallback. Repaired local Linux build packaging modes (non-root service access), test ordering, configured admin origin and authenticated admin workflow; added upload/identity regression and synthetic secret scan; local audit and verification evidence covered by manifest. Corrected CMS absolute same-origin photo approval, discovery feed photo handling, individual shade replacement and missing parent photo detection. Restricted public review reads to public columns. Extended SEO/live crawl with zero-review/agency attribution and unauthorized settings/reviews access assertions. Added exact-main local promotion command with checksum verification, backup/restore, existing rollback and additive migration guard, and live crawl. No image, stock, order, database or VPS change performed. Full fresh build blocked by unavailable Actions quota and no repository clone network in execution environment; owner runs isolated build before promotion. Do not present implementation as verified production acceptance.

## 2026-12-13 — direct production workflow
Added owner-triggered single VPS build and promotion workflow using exact main, non-login build account, private scratch DB, constrained systemd build scope, sequential Next builds, no release tarball and scratch cleanup. Reuses existing rollback-safe upgrader via explicit prepared-release gate after backup and restore verification. Does not modify other sites, production credentials, stock or media. Retains previous active release and does not automatically prune existing backups. Not yet executed; resource checks may refuse on the current VPS. Browser/admin end-to-end acceptance and live email receipt still required.

## 2026-12-13 — production command and Merchant source recovery
Owner log confirmed transient service exited 127 because relative script path was resolved outside checkout. Active release remained 55afc2f; public Google XML returned 404, so the newer review and merchant schema fixes had not been deployed. Use absolute script path and explicit systemd working directory. Enable Merchant feed by default in new web unit (explicit environment override and COD gate retained), preserve catalogue approval gates, accept confirmed absence of manufacturer identifiers only with owner attestation, add feed counts and XML validation, and use actual variant price in feed descriptions. Admin diagnostics updated. Lowered initial direct-build resource floor to 3 GiB free and 1024 MiB available RAM with combined RAM/swap floor 1840 MiB; cgroup memory limit, disk reserve, backups and rollback remain. Build may still fail on constrained host. No live change or new build verified. No fabricated reviews, product identifiers or handling-time promise.

## 2026-12-13 — constrained VPS preflight adjustment
Owner log: corrected absolute-path deployment reached preflight but exited before build at 1005 MiB available RAM and 922 MiB free swap (previous RAM floor 1024 MiB). Adjusted bounded build floor to 960 MiB physical plus 1840 MiB combined availability; reserve 384 MiB physical RAM, reserve up to 128 MiB available swap, cap build swap at 1024 MiB, require at least 1280 MiB combined cgroup budget. Existing disk, backup, isolated DB, test, and rollback checks retained. Log actual build budget. No swap file, global service changes or production writes made. This permits the reported snapshot to reach build, not proof the constrained host can complete it; if actual cgroup OOM occurs, more resources are needed rather than bypassing tests. Active release still reported 55afc2f; latest feed and review fixes await deployment.

## 2026-12-13 — owner-approved catalogue brand backfill and Merchant priorities
Inspected all 68 repository catalogue records. 42 have an explicit recognizable title brand, 26 have generic or ambiguous names. Added a root-operated, idempotent title/slug-constrained data update that fills blank metadata.brand only, preserves existing values, and attaches the owner-requested white-background Kiko main image (1000x1000 JPEG, SHA-256 checked, AI-edited provenance in metadata and IPTC XMP). No shade image is inferred from the general image; changed Kiko image invalidates prior image/merchant attestation. A private field snapshot and transaction protect existing catalogue data; no seed, stock or price changes. Feed groups PREMIUM, MAKEUP_DEALS and STANDARD via custom_label_0 and PRIORITY via custom_label_1, priority order and group counts. Labels are campaign controls, not ranking guarantees. Brand backfill is not an assertion of genuine stock/photo/identifier verification; no approval flags set true and no GTIN/MPN invented. No direct VPS connection, update not executed; labels need next verified release. Current Merchant feed may remain empty until genuine photo and identifier requirements met.

## 2026-12-13 — all-product discovery and Merchant coverage
Owner reported review and aggregateRating warnings. Google product snippet guidance permits offers without ratings; retain genuine approved reviews only. Owner-provided 871f48d live log passed 122/122 technical crawl; feed returned No eligible products. Added smartphone Googlebot-user-agent public crawl assertions (not Google's own live inspection), reject invalid zero/empty rating markup, compare active production DB products against XML and HTML sitemap and report exact offer gate counts. CMS lists premium and deals first and shows per-product eligible offers, not just field presence. Product-group markup includes available active shade photos. Feed approval rules retained; titles alone do not verify photographs or manufacturer identifiers. Direct live web retrieval unavailable and OpenSEO has no connected Search Console account. No new deployment or actual Google index status verified. Owner must run existing direct VPS deployment; genuine catalogue approvals, reviews, and Google validation remain outstanding.

## 2026-12-14 — Merchant catalogue completion workflow
Owner log confirmed 42 title-derived brands committed, 68 active products in both sitemaps, 73 offers, 26 missing brands and zero eligible Merchant offers. Removed the local-only image restriction for existing store-owned Shopify CDN paths (stable version query allowed); shared URL validation across Google XML, discovery feed, single-product approval, bulk approval and CMS diagnostics, with corresponding Python audit validation. Added owner-only /products/merchant screen, priority order, prefilled brands/identifiers, image previews, explicit selected-product attestation, transactional metadata-only updates, optimistic version check, per-product audit and genuine unbranded/identifier-absence support without guessed data. Existing product edits retain unbranded status. Added URL/GTIN assertions and isolated sequential API batch smoke (authorization, missing identifier, explicit confirmation, stale version, stock/price preservation). No production catalogue write or image approval inferred. 42 existing brand updates confirmed by owner logs; no direct VPS access. Fresh deployment/tests and actual physical product/identifier/photo approval remain required. AI-generated images require accurate depiction, rights and required IPTC metadata; approved CDN URL syntax alone is not a claim of compliance.


## 2026-12-14 — strict Merchant verification
Added optional actual image response checks (Googlebot-Image user agent, bounded range read, content signature and MIME, no redirects), identifier/price checks and strict full-catalogue feed reconciliation by exact offer ID. Normal deployment keeps partial feed permissible; final acceptance requires `python3 scripts/catalogue-readiness.py --require-all` and `python3 scripts/merchant-feed-check.py --verify-images --require-all`. Google's published Shopping/free-listing country lists omit Pakistan; owner must verify account eligibility rather than target a country not served. Organic product rich results are separate. Source only; no new deployment or Google acceptance.

## 2026-12-14 — 100-point audit Phase 1 partial implementation

Branched from main 9ebe4da5. Source fixes: distinct photo/identity/approval counters, owner-only navigation visibility, exact offer references and shade thumbnails, identifier form checks, isolated variant JSON-LD image arrays, full-coverage check invokes existing exact DB offer-ID audit. Added owner/anonymous route, shade-schema and synthetic approved feed canary checks to the existing isolated build path. No production changes, no Google changes and no test order. Full test suite not executed: repository clone blocked by DNS and pnpm unavailable locally. Phase 1 remains open; no subsequent phase started. Do not merge or promote until review and isolated tests pass.

## 2026-12-14 — Phase 1 implementation follow-up
Owner confirmed final-only VPS deployment and exhausted Actions quota. Added dedicated missing-evidence CSV with stable offer/SKU/version keys, dry-run field diff, transactional apply and explicit held approval. Retain supplier evidence on owner approval, separate actual brand/GTIN/MPN/absence, reject duplicate shade URLs, share identity and public title rules across feed/schema/JSON/admin, fix legacy Rhode fragment without guessing volume, full image decode/dimension checks via Pillow. Added fixture checks for evidence import and 26 pure helper regression assertions; local strict TypeScript helper compile and 26 assertions passed against verified blob 84118b799ca939d8ea909c6ce7cb95d0a86603e6. Full build, DB/browser tests and owner assets/policies remain open. No production, Google or order mutations. Final build/deploy remains owner-operated after all phases.

## 2026-12-14 — Phase 1 source closure
Completed structured makeup-set manifests (item quantity/name/size/shade, fixed/assorted, main-item distinction), owner-only editor and CSV preview/apply using existing JSON metadata, hold-on-change semantics, shared Merchant classifications, storefront and JSON-LD contents, XML retailer multipack/bundle fields, independent read-only gallery decode and exact DB/feed/JSON parity. Added isolated pack import/approval and two-canary integration gates. Verified strict TypeScript helper and 46/46 pure rule assertions locally against exact Git blobs 34427146dcf9fc204f611ab141a4ca12e29b5d89 and 6fdd600db85ff68dc62a0d572af50c30baf20836, with fixed site-origin stub. Full app compile, database, browser, Google and live media verification still pending; no production changes or new orders. No migration. Owner evidence/policy decisions explicitly held. Deployment remains last after all phases.

## 2026-12-14 — Audit Phase 2 first checkpoint
Continued from exact Phase 1 head on `audit-100-phase-2`. Implemented variant-specific catalogue search/stock/delivered budgets, category scope preservation, named finish/shade filtering, pagination, accurate price ranges and checkout-aware cards, native Quick Shop links, scoped gallery events with missing-shade warnings, accessible zoom and thumbnails, shade URL history and Quick Shop selection. Clarified return links and checkout required fields, email purpose and delivery estimates; abort/version guards for discount requests. Strict local TypeScript helper compile and 27/27 assertions passed against exact Git blobs d517529b5c574f17669a692f5f028a60eda3bc1e and dcbd6c710fb5df3408a8e0a23f8e15bd5101fc11, using Product interface stub; final native build runs new regression. Full app/build/DB/browser verification pending. Remaining checkout transaction and fulfilment tasks open. No production changes, migrations or orders.

## 2026-12-14 — Phase 2 source handoff
Owner confirms zayd@threezero.agency is the correct store support mailbox. Source default retains it; SMTP unchanged. Completed main shopping hierarchy and offer-specific search/card/gallery improvements, shared quote resolver and batch reads, quote reconfirmation, same-attempt recovery and redacted receipt, tracking prefill, COD settlement reference, unpaid return distinction and PKT timestamps. Local exact-blob checks: 27 discovery assertions and 10 checkout tests passed. Isolated DB and HTTP tests extended, not run. Courier coverage and owner assets remain factual inputs. No deployment or customer/stock/order mutation. Phase 3 starts by owner request with release verification still pending.

## 2026-12-14 — Phase 3 started
Created branch from Phase 2 source handoff. Added dashboard COD buckets, differentiated order labels, Save & stay and queue navigation, expired-session logout cookie clearing, and retryable tracking outage response. Phase 3 remains in progress. All final isolated acceptance remains required; no deployment or live data mutations.

## 2026-12-14 — Audit Phase 3 source handoff
Admin editor, media, inventory, content, exports, discount, reviews and activity workflows; DB-backed shared rate limits, owner revocation, upload re-encoding, privacy and email queue improvements; explicit isolated verification and separate additive migration approval. 25 local checks passed; full runtime acceptance pending. No production or Google changes.

### Low-storage VPS verification follow-up
Removed fixed 3 GiB build admission gate at owner request. Candidate disk usage monitored with a 256 MiB emergency reserve; hardlink install, no side-effect cache, disposable package store removed after Prisma generation, per-app build caches removed early. Candidate stage logs retained. Production backup/switch, RAM isolation and security checks unchanged; VPS acceptance pending.

### Isolated VPS verification follow-up (14 December)
Owner log for 09539f6 confirms 46 Merchant, 27 discovery, 17 privacy, 8 media, 6 SMTP and 10 checkout checks passed; shared rate-limit concurrency/expiry/independent process and marketing payload checks also passed. Isolated PostgreSQL initialized, database and web typecheck reached and passed before admin typecheck failed. Corrected variant narrowing, validated pack JSON assignment, and isolated decoder ProcessEnv typing in c5a5365 / 6032af2. Full rerun required; no live changes or resource-limit changes.

### Isolated VPS lint follow-up
Owner log for dcae9a8 confirms all three explicit TypeScript checks reached completion. Admin ESLint rejected three literal JSX apostrophes in MerchantBatch.tsx; corrected in a891124. Image warnings are nonblocking. Web lint and full build/HTTP acceptance still require rerun; no production changes, no gate bypass.


### 15 December independent release follow-up
PRs #6–#8 are merged (f555040, same source tree as independently tested 28b06c9). Post-audit candidate includes lock-before-snapshot, guarded core crawl and explicit rollback outcome, separate Merchant result, bounded checkout contention recovery and new isolated concurrency/rollback/restock cases, sparse product edits, inventory search/cursor paging and offer-level evidence diagnostics. Actual code/build/DB/HTTP/browser verification of this candidate is pending; baseline evidence must not be attributed to it. No new migration, production data writes, Google submissions or approval. Merchant remains blocked on actual evidence; 200×200 shared KIKO image is temporary. Preserve CDN, historical migrations, legacy recovery tooling and saveStoreContent until downstream operator dependency is ruled out. See RELEASE_HANDOFF.md.


### 16 December release follow-up (owner Merchant screenshot)
Owner screenshot shows 59 automatically discovered products, zero directly provided products and one not being shown. This supersedes any suggestion that zero custom-feed eligible products means zero Google listings; custom XML eligibility, Google's automatic discovery, and approved/displayed status are separate. Catalogue evidence, CMS content and Merchant Center actions are owner/Dot scope. No change to live approvals or products. Google Customer Reviews public country eligibility (https://support.google.com/merchants/answer/14629803) does not list Pakistan; integration setup UI alone is not proof of eligibility. Keep survey and badge inactive, transmit no checkout PII to Google Customer Reviews until account-specific Pakistan support and agreement are confirmed. Existing delivered-order verified reviews remain unchanged. The current receipt is rendered in checkout; a dedicated secure confirmation route and accurate delivery-date calculation would be prerequisites if eligibility changes. Optional GTIN must be verified. No fabricated ratings. Added deterministic retry exhaustion/replay tests and optional isolated desktop/mobile Quick Shop → COD/response loss → tracking browser regression; exact candidate runtime acceptance remains pending. Do not install Chromium on the shared VPS. No new migrations or dependencies.


### 16 December: exact live release and notification cutover
Web health now includes the actual native process release SHA, derived from its working directory (null outside a native release), without exposing a filesystem path. Native promotion compares the loopback and public health SHA and both service process directories with the verified candidate. Notification timer remains stopped during core acceptance; an undrained old worker prevents the application switch. A timer failure after core acceptance reports a nonzero result with the healthy application retained rather than risking a rollback during email delivery. Added eight pure release revision assertions to the existing isolated runner. No new migrations, external integration activation or production changes. Full frozen install, app builds, DB/HTTP/browser tests and deployment drill of the combined candidate remain mandatory.

### 19 December — PR #9 local acceptance
Corrected the auth fixture to use a separate HTTPS public merchant origin and assert HTTP rejection without changing the production guard. Updated browser selectors to use native Quick Shop anchors; the mobile regression also tests the no-JavaScript product navigation fallback. Browser scripts syntax-checked only; browser execution remains owner QA.
Local environment Node 24.24.0, pnpm 9.12.0, disposable PostgreSQL 16.16: frozen install, Prisma validate/generate, nine migrations and repeated seed, all three typechecks, lint (existing warnings), both production builds, 14 checkout unit tests, checkout/fulfilment/review integration, auth, 46 merchant, 27 discovery, 17 privacy, 8 release revision, 6 SMTP and 8 media tests, shared rate-limit tests, release-lock regression, 122-page SEO crawl and isolated merchant/admin/HTTP checkout recovery checks passed. Initial SEO run used a DB already modified by checkout fixtures and failed the 68-product inventory assertion; fresh seed passed unchanged. No live checks, Actions, browser runs, production writes or deployment.

# Éclat by Tuba — Extremely Detailed Project Plan

**Version:** 2.1  
**Date locked:** 26–27 Sep 2026  
**Theme:** Soft Gloss Pastel (LOCKED)  
**Font:** Plus Jakarta Sans ONLY (LOCKED)  
**Source of truth for phases:** **this file only**  
**Product data:** catalog + approved Kiko add — never invent  
**Ops:** All Pakistan · COD · **Shipping Rs 250**

Any agent must follow these phases in order. Do not invent new phases.

---

## GLOBAL RULES (apply to every phase)

- **One font only:** Plus Jakarta Sans (400/500/600/700).
- **Theme locked:** Soft Gloss Pastel — DESIGN_TOKENS.md only.
- **Mobile-first:** FCP target < 1.2s mid-range PK mobile; admin usable on phone.
- **Surgical changes only:** Edit existing files. Do not create new style/logic files if fix fits existing code.
- **No new plan/doc sprawl:** Do **not** create extra markdown plans (`SEO_AEO_PLAN.md`, phase note files, etc.). Put **all phase detail inside this PROJECT_PLAN.md** under the relevant phase. Allowed fixed docs only: PROJECT_PLAN.md, PHASES_STATUS.md, HISTORY.md, AGENTS.md, DESIGN_TOKENS.md, PRODUCTS_CATALOG.md.
- **Log everything:** Every change → HISTORY.md.
- **No invented products** beyond catalog + owner-approved adds (Kiko).
- **Reviews:** orderId required (verified buyers only).
- **Libraries:** No heavy new libs without HISTORY justification.
- **Performance sacred.**

---

## PHASE 0 — Design Token Lock + Repo Skeleton + Core Docs

**Goal:** Lock visual system + monorepo foundation.

### Tasks
1. DESIGN_TOKENS.md (Soft Gloss Pastel).
2. AGENTS.md strict rules.
3. HISTORY.md seeded.
4. Turborepo + pnpm: apps/web, apps/admin, packages.
5. Root configs, .env.example.
6. Plus Jakarta Sans only.
7. Tailwind/CSS variables from tokens.
8. Soft Gloss on storefront + admin shells.

### Acceptance / DoD
Tokens locked, monorepo runs, Soft Gloss visible, no second font.

---

## PHASE 1 — DB Schema + Auth + Admin Shell

### Tasks
Prisma full schema (Review requires orderId). JWT admin auth. Mobile admin shell. Rate limit auth. Seed admin only.

### DoD
Auth on all admin routes; mobile shell; Soft Gloss on admin.

---

## PHASE 2 — Product CRUD + Media + Grids

### Tasks
Admin product CRUD, media compress, storefront Soft Gloss cards/grids, collections shell.

### DoD
CRUD + media + performant mobile grids.

---

## PHASE 3 — Cart + Checkout + Orders

### Tasks
Cart, checkout (COD + Stripe + local methods), admin orders, email mock/Resend, rate limit checkout. Shipping cost **Rs 250** sitewide fact.

### DoD
Order path works; admin can fulfill.

---

## PHASE 4 — Advanced PDP + Verified Reviews

### Tasks
Full PDP, verified reviews only, JSON-LD start.

### DoD
PDP conversion-ready; reviews need orderId.

---

## PHASE 5 — Analytics + Pixels

### Tasks
Admin analytics incl. **avg session duration**, Meta/GA4 pixels, funnel events.

### DoD
Owner sees metrics on phone; pixels ready.

---

## PHASE 6 — Play Element + Settings

### Tasks
Cherry SVG play element; admin payments + email + play config.

### DoD
Play live lightweight; settings on phone.

---

## PHASE 7 — SEO / AEO / PWA / Security / Performance

**Goal:** Rank for **all catalog products** (not only Rhode/Kiko) in organic results **and** AI Overviews where possible; PWA + security + speed.  
**Honest:** “#1 for every query” is not guaranteed — maximise probability with the checklist below.

### 7.1 Business facts (every page)
- All Pakistan delivery  
- COD  
- Shipping **Rs 250**  
- Verified reviews only  

### 7.2 Product: Kiko 3D Hydra Lipgloss (owner add)
| Field | Value |
|-------|--------|
| Name | Kiko 3D Hydra Lipgloss |
| Slug | `kiko-3d-hydra-lipgloss` |
| Price | **1499** PKR (compare 1999) |
| Shades (6) | 01 Clear, 05 Pearly Pink, 11 Golden Red, 12 Pearly Amaryllis Red, 17 Pearly Mauve, 21 Brun Rose |
| SEO title | Kiko 3D Hydra Lipgloss Pakistan \| 6 Shades \| Rs 1499 \| COD |

Wire into seed (`seed-kiko.ts` → `data.ts`). PDP: shade table, FAQ, schema, COD Rs 250.

### 7.3 SEO kit — every product
1. Unique title `{Product} Pakistan | Price | COD`  
2. Unique meta 150–160 chars + COD Rs 250  
3. Unique H1  
4. 400–800 words original description  
5. FAQ 5–8 → FAQPage schema  
6. Product + Offer schema (PKR)  
7. Review schema only if real ratings  
8. BreadcrumbList  
9. Alt text with product/shade  
10. Internal links (collection + 2 related)  
11. WebP LCP image  
12. Canonical URL  

**Priority:** P0 Rhode peptide, Kiko, Everyday Glam Kit → P1 lip sets/gloss → P2 kits/nails → P3 under 1000/2000 PKR long-tails.

### 7.4 Keywords (pattern per SKU)
`{product} pakistan` · price · COD · lahore · original · `{category} under {price}`  
Hero: rhode lip peptide pakistan, kiko 3d hydra / kiko lipgloss pakistan, lip sets, glam kit, press-on nails, etc.

### 7.5 AEO (AI Overview)
Answer-first first ~40 words; one-sentence FAQ leads; definition boxes; comparison tables; Last updated; entity name consistency; Organization clarity; Urdu+EN FAQ where demand; no thin AI spam; HowTo/ItemList schema where fit; HTML text not image-only copy; align FAQs to real PAA-style queries.

### 7.6 Technical (code tasks)
- Dynamic sitemap.xml + robots.txt  
- OG + Twitter per product  
- JSON-LD Product/Offer/FAQ/Breadcrumb/ItemList  
- noindex cart/checkout/account  
- Canonicals; 301 old Shopify URLs if any  
- CWV: LCP/CLS; preload hero only  
- PWA manifest (+ light SW optional)  
- Security headers/CSP/rate-limit audit; secrets never client-side  
- GSC submit sitemap  

### 7.7 Content pillars (min)
1. Rhode Lip Peptide Pakistan (price, COD, authenticity)  
2. Kiko 3D Hydra Pakistan (6 shades)  
3. Lip sets under 2000 PKR  
4. Everyday glam kit contents  
5. Imported makeup COD Pakistan / shipping Rs 250  

### 7.8 Off-page / traffic (execute over time)
GBP if applicable; Pinterest/TikTok exact names; micro-influencers disclose; PK blog outreach; Shorts + transcripts; email restock; digital PR; broken-link reclaim; no doorway city spam.

### 7.9 E-E-A-T / Pakistan
Real About + contact; policies linked; verified reviews with shade names; footer trust: **COD · Rs 250 · all Pakistan**; honest original/imported claims only.

### 7.10 Measurement
GSC by product query; CTR title tests; monthly AI Overview check sheet; expand FAQ from queries; HISTORY log SEO changes.

### 7.11 Extended tactic backlog (batch 2 — agents must use)

**AEO 1–25:** answer-first PDP; short FAQ leads; PAA-style FAQs; HowTo schema; ItemList hubs; entity spelling; brand+product+PK links; TL;DR; tables; no stuffing; original photos; video transcripts; Updated date; author line; only verifiable facts; topic clusters; Q&A only if substantial; speakable bullets; define jargon once; no doorway pages; one price canonical per hero; shipping structured data if possible; HTML-visible copy; fast HTML; match Overview-query phrasing.

**Technical 26–45:** self-canonicals; noindex private flows; clean pagination; fix redirects/mixed content; 301 legacy; param canonical; HSTS; preload LCP only; fetchpriority hero; lazy below-fold; small critical CSS; async pixels; CLS stability; useful 404; sitemap split later; image sitemap P0; hreflang only if real; SSR/static PDP HTML; weekly GSC coverage; fix thin crawled-not-indexed.

**On-page 46–70:** ~60 char titles; related H1; secondary H2s; SEO filenames; good alts; 1+2 keywords max; one careful brand outbound; 3–5 internal links/guide; cornerstone hubs; honest stock; owned comparisons; who-it’s-for; care sections; unique bundles; seasonal yearly; Urdu FAQ; glossary; WhatsApp→FAQ; no thin manufacturer paste; completeness > wordcount; TOC; no CLS from TOC; linkable charts; price-check dates; no duplicate thin SKUs.

**Trust 71–82:** real About; contact; policies; verified reviews; shade names in reviews; honest returns; proof for “original”; human presence; NAP if GBP; ATC trust copy; no fake timers; disclose affiliates.

**Pakistan 83–92:** Rs 250 footer strip; truthful city FAQs only; local pay methods; PKR schema; GSC Urdu queries; value-first communities; MUA lookbooks; real local mentions; courier page if true; real dispatch cutoffs.

**Off-page 93–110:** PR data stories; journalist requests; broken links; unlinked mentions; podcasts; Pinterest; no wiki spam; embeddable swatches; student discount page; non-competing cross-links; annual trends asset; Reel transcripts; helpful forums; Quora; live replay pages; courier features; tracked creators; reclaim post-migration mentions.

**Measure 111–120:** weekly GSC product filter; rank P0; low CTR → rewrite; snippet tests; bounce→answer+speed; Overview win/loss sheet; quarterly FAQ expand; prune thin fails; HISTORY SEO logs; re-crawl after PDP upgrades.

### 7.12 This-week code priority
1. Answer-first + FAQ schema P0 PDPs  
2. Sitewide COD + Rs 250 copy  
3. Sitemap + Product JSON-LD  
4. Merge Kiko into seed + variants  
5. Rhode/Kiko pillar pages or drafts  
6. GSC when domain live  

### Phase 7 Acceptance Criteria
- [ ] Kiko live @ 1499 with 6 shades in data layer  
- [ ] Shipping Rs 250 + COD + all Pakistan consistent in UI  
- [ ] sitemap.xml + robots.txt  
- [ ] Product (+ FAQ on P0) JSON-LD  
- [ ] SEO title/description used in metadata  
- [ ] PWA manifest basics  
- [ ] Security/performance audit notes in HISTORY  
- [ ] Soft Gloss + single font still enforced  
- [ ] No extra SEO plan files (all detail stays in this Phase 7 section)  

### Phase 7 Definition of Done
Technical SEO live; AEO-oriented PDP/FAQ/schema on priority SKUs; Kiko + shipping facts; PWA/security/perf acceptable; all tactics tracked only via this Phase 7 section + HISTORY.

---

## PHASE 8 — Import 67 Products + Launch

Import catalog (+ Kiko), collections, final settings, E2E COD test, launch checklist (theme, verified reviews, analytics, play, mobile admin, HISTORY).

### DoD
Full catalog purchasable; owner manages from phone.

---

## How agents must use this file

1. Read **this PROJECT_PLAN.md** before code.  
2. Work only current incomplete phase (PHASES_STATUS.md).  
3. Update PHASES_STATUS + HISTORY when done.  
4. Never change theme/font.  
5. Surgical edits.  
6. **Never add parallel plan markdown files** — extend the phase section here.

**Soft Gloss Pastel + Plus Jakarta Sans + Verified Reviews + Avg Session + Play + SEO/AEO in Phase 7 only = path forward.**

## Launch priority override (2026-12-08)
Independent VPS storefront and COD only. P0: DB, lock/migrations, stock/media verification, transactional checkout, durable customer/merchant emails, responsive boutique, consent-aware Meta and staging tests. P1: durable CMS, analytics, SEO and fulfilment. P2: optional gateways and automation. Existing phase numbers remain historical; no launch before evidence. No Shopify access required. Preserve source/slugs; no invented authenticity or discounts. No DNS cutover before staging and owner approval.

### Current VPS launch adaptation (2026-12-08)
Use native CI-built artifact, existing PostgreSQL with separate database/role, and non-root systemd services on 3300/3301. Do not install Docker or compile on low-resource VPS. Require reviewed disk headroom, backup/restore, verified emails and inventory before enabling COD. Preserve all existing projects and DNS.

Launch gate: install supplied Eclat brand assets, verify real SMTP customer/merchant receipt, confirm catalogue stock and prices, and complete HTTPS cutover; only then enable COD. Core Web Vitals must be measured after deployment.

Owner-approved direction: decorative SVG and CSS instead of heavy bitmap covers; real product photos separately, lightweight responsive navigation and collection discovery; target Lighthouse 95–100 and good field LCP/INP/CLS, measure instead of promise. City content must contain independently useful delivery or buying information, not duplicate location-keyword pages.

Phase 1 execution: fix build, verify CI, upgrade existing installation without rerunning seed, preserve rollback, inspect stock counts, activate COD after verified stock/email. WhatsApp CTA uses owner-provided E.164 number via STORE_WHATSAPP_NUMBER; otherwise contact link. No fake stock or simulated sales.

Mobile discovery: persistent favourites, compact square product cards and short transform-only shopping feedback. Keep all decoration SVG/CSS, no forced prompts. Priority product guides use live catalogue pricing and actual shade names, link to relevant product and collection pages. Avoid false brand claims and repeated city doorway content.

Phase 3 SEO launch checklist: run CI HTTP crawl, verify all 68 product titles/schema, eight collection URLs, six city delivery guides and XML image sitemap. After final deploy and catalogue approval, remove staging noindex, verify Google Search Console ownership, submit sitemaps, inspect representative URLs and monitor indexing. Public /catalogue.json is read-only; /feeds/products.jsonl requires STORE_DISCOVERY_FEED_ENABLED=true, checkout active, and explicit per-item discoveryApproved/brand plus local photo. Merchant onboarding and native agent checkout are separate, not implied. Avoid publishing unsubstantiated brand, stock, local branch or discount claims.

Owner-confirmed support WhatsApp +92 328 4824079 is the public help/returns/order contact. Final upgrade: run editorial dry-run then apply-catalog-editorial --apply; it only updates archive-matching fields and does not overwrite manual edits, prices, stock or images. Initialize owner-confirmed 20 units per simple product separately if needed; variants need explicit per-shade allocation totaling 20. Verify real inbox delivery before enabling COD. Search ranking work: price-in-Pakistan intent, shade-specific links, comparison/total-delivered-cost guides, useful city addressing, accurate schema, real product photos and external editorial mentions; use Search Console query/impression data after indexing, not guessed search volumes. Google AI uses ordinary search quality and does not require llms.txt. OpenAI standard discovery feeds currently target US; Pakistan market approval required before enabling discovery export.

Phase 4 continuation (owner's recovery roadmap): collection and product/shade edits, homepage/branding content, audit, CSV export, real analytics, order tracking/reviews, purchase CAPI and consented attribution. Additive DB migration requires explicit approved upgrade with PostgreSQL backup. Keep discounts/CSV imports, staff permissions, status notifications and actual marketing integrations on remaining checklist. Do not expose internal review flags in public copy. Prioritise Rhode, Kiko and Glam Kit, with useful shade/budget/gift guides linked to product and city pages, and Search Console post-launch measurement. Avoid low-quality doorway or scaled pages. Verify GSC ownership now; submit sitemap.xml and sitemap-images.xml once noindex is removed on final release.

## Commercial-search launch priorities (owner direction)
Primary KPI: organic purchases and qualified shopping sessions, not informational traffic. Assign one main URL per commercial intent. Product name + price / buy / COD intent → canonical product URL; product type + shopping intent → canonical collection; shade + price → preselected shade URL with parent canonical; delivered budget and distinct product combination → curated shopping guide; city + shopping/delivery intent → existing city page. Do not publish repeated brand-by-neighbourhood doorway pages.

| Commercial query family | Primary destination |
|---|---|
| Rhode lip tint price in Pakistan; buy Rhode lip tint online | /products/rhode-lip-tint |
| Rhode lip peptide set of 4 price Pakistan | /products/4-rhode-lip-peptide |
| Kiko 3D Hydra lip gloss price Pakistan; Kiko COD | /products/kiko-3d-hydra-lipgloss |
| Kiko 01 Clear, 05 Pearly Pink, 11 Golden Red, 12 Pearly Amaryllis Red, 17 Pearly Mauve, 21 Brun Rose + price Pakistan | /products/kiko-3d-hydra-lipgloss?shade=actual-variant-id (parent canonical) |
| 8 piece makeup kit price Pakistan | /products/eclat-everyday-glam-kit |
| buy lip gloss / lip tint online Pakistan | /collections/lip-gloss |
| lip combo set / lipstick bundle Pakistan | /collections/lip-sets |
| makeup kit / makeup bundle price Pakistan | /collections/cosmetic-kits |
| lip liner and gloss combo Pakistan | /guides/lip-liner-gloss-combo-pakistan |
| makeup kits under Rs 3000 delivered | /guides/makeup-kits-under-3000-pakistan |
| lip sets under Rs 2000 | /guides/lip-sets-under-2000 |
| buy makeup online Lahore / Karachi / Islamabad COD | /delivery/{city} |

Long-tail modifiers for all 68 products: actual name, pack size, colour when known, PKR price, COD and real shipping. Search results evidence is qualitative, not keyword-volume/difficulty data. Initial local focus DHA/Gulberg Lahore, DHA/Clifton Karachi, central Islamabad sectors; validate demand and conversions from Search Console and actual city orders. No physical branches implied.
Google Merchant Center supports eligible Pakistan free listings (https://support.google.com/merchants/answer/13693394?hl=en-ca). Prepared /feeds/google.xml (disabled unless GOOGLE_MERCHANT_FEED_ENABLED=true and COD enabled). Requires approved real product identity, new condition, local product photo, and actual GTIN or MPN for each item/shade. No invented identifiers, fake discounts or counterfeit listings. No products submitted. Configure verified courier timelines, domain ownership, return policy and eligible product identity in Merchant Center after launch. Use Search Console and actual order attribution to prioritize pages earning high-impression commercial queries; improve copy, availability, photography, relevant editorial references, and conversion. Never buy spam links or promise first-page ranking.

## Phase 5 execution: production acceptance
1. Lock and audit dependencies; migrate to supported Next 16 and isolated supported Node LTS without global VPS changes. Keep previous release and test all routes, middleware/auth, Prisma and mobile checkout. Security audit is a launch gate, not a guarantee.
2. Run private database and media backup, isolated restore drill and read-only preflight. Keep encrypted offsite copy and separate root-only configuration backup; live DB/media snapshots are not atomic across both systems, so use a quiescent maintenance window for final consistent backup.
3. Test real stock, photo URLs, COD receipt and status notifications. Confirm owner/merchant and customer inbox delivery. Enable indexing only after final launch approval; submit XML and image sitemaps and evaluate purchase-intent search terms.
4. Live Meta/GA4 credentials and delivery verification, catalogue eligibility and real analytics remain external acceptance requirements. No made-up score, ranking, provider delivery or revenue.

Inventory correction supersedes earlier total-per-product allocation: owner confirmed 20 per simple SKU and 20 per shade. Apply once with deploy/native/initialize-confirmed-stock.sql on the empty-order, zero-stock, 68-product/six-shade snapshot; existing inventory, changed catalogue or previous marker aborts. Parent of Kiko stays zero; aggregate availability from shades. Keep COD/indexing disabled until launch gates pass.

Owner requests main branch updates for review. CI on main produces isolated browser screenshots even while dependency audit fails; native release packaging is gated on successful audit plus functional checks. No automatic VPS deployment. Review screenshots or protected preview before production switch.

Visual acceptance: owner-provided logo/favicon, no raster hero, SVG beauty collections and background, square image containers, two-column mobile and four/five-column desktop product layouts, compact product details and house/street/area/city/province delivery fields. No boutique copy or internal stock verification/queue status in shopper UI. Actual production review required after security-gated deployment.

Interim supported Next 15.5.29 patch plus React 19 and PostCSS 8.5.34. Move to active Next 16 LTS before Jan 31 2027. Verify current Node 22 security patch, install only in Eclat runtime directory, no global system changes. CI generated lock and dependency audit must pass before promotion. Phase 6: actual commercial launch acceptance, product media, marketing test events, Search Console, purchase-intent measurement and ongoing conversion improvements.


### Launch acceptance override (2026-12-09)
P0 COD only, no placeholder payment methods, no fake reviews, verified stock. Shopper UX acceptance: mobile sticky header; menu, shopping bag and favourites open as modal drawers without pushing page; close via Escape, backdrop, close button; compact square images; accessible direct buy actions, shade and quantity controls; short product-specific content, generic FAQs in support; transparent wordmark; lightweight interactive SVG hero and compact footer. Confirm server-priced committed order, durable outbox, actual customer/merchant receipt, inventory decrement and cancellation/restock with owner approval. New design must pass CI and actual mobile/desktop acceptance before final sign-off.


### Consolidated search/performance acceptance
Target the Makeup Deals collection (retain /collections/cosmetic-kits), party/wedding/full makeup deals, birthday/engagement gifts, budget deals, Rhode, Kiko and Everyday Glam Deal. Keep existing URLs; no doorway pages, fabricated rankings, or hidden keyword stuffing. Prioritise responsive images, reduced prefetch and hydration work, compact lightweight SVG logo, actual-device visual review. Record performance on clean mobile profile and separate lab from field metrics; owner baseline LCP 8.8s/TBT 5.79s. Public crawl allowed per owner; private pages/admin remain noindex. Owner submits sitemaps. Actual volume/difficulty, indexing, authority and AI citations require external evidence; no invented metrics or links.


### Conversion release gate
Verify quick shop shade selection, cart and saved-item purchasing, dynamic admin product inclusion, relevant optional suggestions, share/copy feedback, no overflow at 320/390/768/1280 widths, keyboard/dialog accessibility, compact checkout with confirmed total, server order/stock/outbox integrity and real delivery email. Record numerical keyword opportunities and link outreach progress in SEO_RESEARCH_PAKISTAN.md. Keep production on existing release until consolidated CI passes and owner authorizes deployment.


### Phase 7 — Search Console remediation (2026-12-12)
Use owner exports, not inferred rankings: last 24h 93 impressions, 0 clicks, weighted avg position about 11.4; Pakistan 66 impressions (position 9.8), mobile 82. Prioritize XQM BB cream, Emelie powders/foundation, press-on nails and Everyday Glam alongside Rhode/Kiko. Merchant report: 6 missing image items (exact affected URLs not exported; owner will add Kiko photos), 20 offers each missing deliveryTime/return policy/global identifiers. Product snippets 15 valid, 0 invalid, review/aggregateRating recommended warnings on 15. Apply factual shipping/return policy to all offers, publish only approved identity data and real approved purchase reviews. Keep image uploads and product identity verification in owner CMS; do not infer GTIN or fabricate ratings. After successful CI and owner deployment, run live-readiness.py and GSC live tests, then request validation for resolved issues. Index coverage, real ranking, measured CTR and AI visibility need external evidence; no guaranteed 95% ranking claim.


### P0/P1 review collection and release continuity — 2026-12-13
Every product displays its own review count, empty state, rating and approved feedback. Keep verified purchases: match a delivered order by entered email, send one-time email code through existing private SMTP worker, collect display name, rating and review without requiring an order number. Persist challenge state in PostgreSQL, hash codes, expire in 15 minutes after send, cap guesses and issuance, avoid revealing order existence, atomically consume and create a pending review, enforce existing unique product/order constraint. No fake ratings, no public email/order ID or SMTP credentials. Managed by Threezero Agency on behalf of Éclat, not an independent certification. Invite actual delivered customers via product links. Record approval/hide actions and legitimate hide reasons. Add admin queue counts and review status filters. Additive migration only; previous release and real DB backup retained. New isolated DB and browser regressions. Actions quota exhausted per owner: build-local-release.sh uses a separate Ubuntu x86_64 workstation, pinned dependencies, production dependency audit, isolated PostgreSQL, unit/type/build/SEO/mobile/checkout/review/restore checks; package exact SHA with checksums, then transfer to VPS. No CI waiver, no tests or seed against production. Actual inbox receipt, live migration, production crawl, catalogue identity/images, GSC validation, performance, Meta/GA4 and conversion/authority remain external acceptance gates.


### Consolidated local release acceptance — 2026-12-13
Do not merge obsolete storage branch #2 (five unique commits, 307 commits behind reviewed main at start of this pass): its S3/Upstash/demo fallback approach conflicts with current dedicated PostgreSQL and persistent media deployment. Preserve existing branch for history. Older UX branch changes have been superseded by later main implementations. Local native build must include real authenticated admin workflow, upload and identity approval regression, all existing checkout/review/SEO/browser checks, dependency audit and isolated restore. Package with service-readable files but private artifact directory; scan compiled output for synthetic build secrets; bind local evidence to manifest. Promote exact origin/main via guarded owner command with backup and restore drill. No production seed, no direct build on constrained shared VPS, no other site changes. Do not claim Google validation or 95+ ranking until evidence exists.

### Catalogue bulk operations — 2026-12-13
Use owner-authorized title brand backfill on exact known slugs; preserve existing approved brand and do not infer unknown manufacturer or assert image/identifier verification. Kiko requested main image is AI-edited, keep provenance and no shade assignment. Group eligible feed offers using custom labels for premium and makeup deals; Google placement is not controlled by feed ordering. Perform direct narrow data update without seed or redundant build; deploy code labels with the next verified production release.

### Merchant batch completion — 2026-12-14
Use one owner-only bulk review screen rather than 68 individual editors. Existing store Shopify CDN URLs are permitted without media duplication, subject to actual image accuracy, rights and required AI provenance. Preserve explicit product identity, new-condition and identifier attestations; allow a truly unbranded product to omit brand rather than assigning the store name to unrelated goods. Never mark unknown identifiers absent. Apply metadata-only transactional batch changes with audit and version checks. Add isolated batch API regressions to direct VPS build; no synthetic production data. Google source fetch after eligible offers exist; distinguish sitemap coverage from actual indexing.


### Merchant final acceptance — Phase 7
After owner review, run `python3 scripts/catalogue-readiness.py --require-all` and `python3 scripts/merchant-feed-check.py --verify-images --require-all`. Require exact active product/offer ID coverage, no duplicate/missing/unexpected IDs, and reachable exported image responses. Image MIME/signature checks do not establish authenticity, rights, dimensions or Google approval. Confirm Pakistan destination eligibility in Merchant Center before importing; never target a market not actually served. Keep organic Product/Offer schema regardless of Shopping destination eligibility.

## 14 December owner audit — three-phase remediation (separate from original phase numbering)

Baseline main: 9ebe4da5f4fe5c22529af5be6b509bd00847e583. Open PR #2 is 392 commits behind main and 5 ahead; do not merge it blindly. Production release SHA is not verified. Preserve the pending owner QA COD order; do not deploy, edit Google settings, change live catalogue or create new real orders.

1. **Audit Phase 1: catalogue and Merchant (01–25, 72–75).** Owner-only review, per-offer image and identity evidence, exact feed/JSON/PDP parity, synthetic canary, truthful policy and owner input. No approval of unverifiable assets. Gate: fixture route, role access, feed and offer set pass.
2. **Audit Phase 2: shopping and COD (26–70).** Storefront UX, shade state, search/filters, quote reconfirmation, idempotent recovery, durable orders, tracking and email. Gate: isolated full purchase and adverse-path suite plus mobile/desktop review.
3. **Audit Phase 3: operations, security and release (71, 76–100).** Admin CRUD/roles, COD accounting, uploads, bounded defensive controls, analytics consent, indexing, backup and rollback. Gate: isolated regression, screenshot and release evidence.

The detailed 100-ID status register is in PHASES_STATUS.md. Phase 1 source remediation is complete; owner evidence and runtime acceptance are deferred to final release by owner instruction. Phase 2 proceeds from its exact source-complete branch without merging or deploying; Phase 3 follows Phase 2. Owner-only asset and policy gaps remain explicit; no release claim from a build alone.


### Audit Phase 2 implementation checkpoint — 2026-12-14
Branch `audit-100-phase-2` begins from Phase 1 head `222475286f1ddd6b067e3a924545a647886120b8`. Preserve the audited order and all live data. Work first on exact-offer search, persistent category filters, gallery, variant price and native navigation, then home/card polish, COD quote and idempotency recovery, address/serviceability, redacted receipt/tracking, fulfilment and accounting. Keep actual product images, no invented cosmetics or verified appearance claims. Final browser tests must cover 390px/mobile and desktop, keyboard and reduced motion, unavailable and different-priced shades, refresh/Back/new-tab, fast filter/discount changes, failed storage/network recovery, amount-change confirmation, secure tracking, and isolated order lifecycle. No intermediate deploy; Phase 1 gates retained. 45 audit IDs (26–70) are distinct findings, recommendations and gates, not 45 confirmed defects.

### Audit Phase 3 source handoff — 2026-12-14
Admin/security source remediation delivered on stacked PR #8. All 100 audit IDs remain tracked. The final build-only verification path and separate explicit migration approval are documented in RELEASE_HANDOFF.md. Local Phase 3 checks: 17 analytics privacy assertions and 8 media tests. Full runtime, browser, backup/restore and Google acceptance remain open; do not deploy before acceptance.


### 18 December 2026 — Storefront, guides and organic visibility (partial source checkpoint, not release-ready)
Base: `f555040f5638e7b210e12b69b90423194c12b8b8`. One draft PR; no production or Google writes. The existing 23 static buying-guide objects plus five bespoke routes make 28 unique guide URLs. The current hub and XML/HTML lists share `guideDirectory`; delivery remains separate. The data-backed guide template moves existing answer sections above cards and uses the existing catalogue price/availability helpers. The confirmed shop-all equivalent redirects permanently to /products. No other legacy path inferred.

Required before completion: isolated production build and mobile/desktop tap-to-feedback and route/image traces; route/action pending feedback and regression tests; reversible CMS migration for every guide including bespoke comparisons; permission-checked draft/publish/preview/unpublish/archive/restore and conflict controls; stable product/variant links; shared database publication eligibility including both XML endpoints, hub, HTML sitemap and related links; exact published lastmod; true 404 tests; genuine product photos and pack evidence; complete pre/post acceptance. No global caching or prefetch changes until instrumented baseline. No release until all build/type/lint/DB/browser acceptance is evidenced. In this session Git clone could not resolve github.com, pnpm was unavailable, the GSC connector is not connected, live URLs were not readable through the public lookup, and the exact private video could not be located. Source inventory checks are not HTTP or runtime tests. Do not deploy or merge this draft.

#### Editorial queue (owner edits in CMS after verified migration; no edits published by this PR)
Owner baseline: Search Console Web /guides/, 8–16 Dec available view, worldwide 97 impressions/2 clicks/21 URL rows, Pakistan 22 impressions/1 click. Exact completed-window Pakistan per-page/query export is unavailable. Seven missing rows cannot be classified individually from the aggregate, except the two inspected URLs below. No penalties, cannibalisation, or ranking conclusions without query evidence. Preserve every URL.

| Guide path | Supplied visibility evidence | Proposed intent/edit |
|---|---|---|
| /guides/party-makeup-deals-pakistan | 19 impressions / 0 clicks | Party-specific makeup format; clarify who each deal suits and distinguish from wedding intent. |
| /guides/mini-capsule-vs-lipstick-set | 12 / 0 | Compare travel/capsule format, verified counts and use, not generic lipstick price. |
| /guides/rhode-vs-kiko | 8 / 0 | Format comparison, not product price; link canonical product pages and distinct shade guides. |
| /guides/makeup-kits-under-3000-pakistan | 7 / 1 | Delivered budget including Rs 250; retain winning intent and distinguish from general makeup deals. |
| /guides/makeup-gifts-pakistan | 3 / 1 | Gift decision hub; link birthday and engagement pages with distinct recipient and occasion intent. |
| /guides/rhode-lip-peptide-pakistan | Indexed by owner-supplied inspection; no row in supplied window | Buying hub; separate individual product price and tint-vs-set comparison. |
| /guides/kiko-3d-hydra-pakistan | Indexed by owner-supplied inspection; no row in supplied window | Buying/shade hub; separate product-price and exact shade comparisons. |

Remaining 21 exact URLs, individual visibility/index state unknown in this session. Join to final Pakistan GSC page and query export before prioritising; inspect a representative sample. Target reader intents below derive from the existing guide copy, not measured query demand.

| Guide path | Existing intent to retain/verify |
|---|---|
| /guides/kiko-clear-vs-pink-lip-gloss | Kiko 01 Clear vs 05 Pearly Pink lip gloss |
| /guides/kiko-brun-rose-vs-pearly-mauve | Kiko 21 Brun Rose vs 17 Pearly Mauve |
| /guides/rhode-lip-tint-vs-peptide-set | Rhode lip tint or four-piece lip peptide set? |
| /guides/lip-gloss-under-2000-pakistan | Lip gloss under Rs 2,000 in Pakistan |
| /guides/lip-liner-gloss-combo-pakistan | Buy Lip Liner & Gloss Combo Sets in Pakistan |
| /guides/pink-vs-brown-beauty-kit | Pink vs Brown Makeup Deal: choose your makeup colour theme |
| /guides/mini-vs-everyday-glam-kit | Mini Glam Deal vs Everyday Glam Deal: what to buy |
| /guides/nude-nail-polish-four-vs-five-pack | 4 vs 5 shade nude nail polish sets in Pakistan |
| /guides/press-on-nails-vs-nail-polish | Press-on nails vs nail polish: choosing a manicure in Pakistan |
| /guides/bb-cream-vs-skin-tint-vs-foundation | BB cream vs skin tint vs foundation in Pakistan |
| /guides/makeup-sponge-vs-brush | Makeup sponge vs brush: choose an applicator in Pakistan |
| /guides/liquid-vs-dry-eyeliner-pakistan | Liquid vs dry eyeliner: eye makeup formats in Pakistan |
| /guides/eye-makeup-under-1500-delivered | Eye makeup under Rs 1,500 including delivery in Pakistan |
| /guides/makeup-tools-under-1000-delivered | Makeup tools under Rs 1,000 delivered in Pakistan |
| /guides/kiko-golden-red-vs-amaryllis-red | Kiko 11 Golden Red vs 12 Pearly Amaryllis Red |
| /guides/three-vs-nine-piece-lip-combo | 3-piece gloss liner oil set vs 9-piece lip essentials bundle |
| /guides/wedding-full-makeup-deals-pakistan | Wedding & Full Makeup Deals in Pakistan |
| /guides/birthday-makeup-gifts-pakistan | Birthday Makeup Gifts & Deals in Pakistan |
| /guides/engagement-makeup-gifts-pakistan | Engagement Makeup Gifts & Deals in Pakistan |
| /guides/lip-sets-under-2000 | Lip sets under Rs 2000 |
| /guides/everyday-glam-kit | Everyday Glam Deal |

XQM exact-price query: 83 impressions / 0 clicks in owner baseline. Existing PDP price/COD is not evidence of photo authenticity or shade completeness. Request genuine pack assets, verified count/size/shades for XQM, Emelie powders/foundation, press-on nails and Rhode set before updating factual copy. Do not assume filenames prove AI provenance. No catalogue/merchant edits. No GSC requests or settings changes.
### 15 December independent release follow-up
PRs #6–#8 are merged (f555040, same source tree as independently tested 28b06c9). Post-audit candidate includes lock-before-snapshot, guarded core crawl and explicit rollback outcome, separate Merchant result, bounded checkout contention recovery and new isolated concurrency/rollback/restock cases, sparse product edits, inventory search/cursor paging and offer-level evidence diagnostics. Actual code/build/DB/HTTP/browser verification of this candidate is pending; baseline evidence must not be attributed to it. No new migration, production data writes, Google submissions or approval. Merchant remains blocked on actual evidence; 200×200 shared KIKO image is temporary. Preserve CDN, historical migrations, legacy recovery tooling and saveStoreContent until downstream operator dependency is ruled out. See RELEASE_HANDOFF.md.


### 16 December release follow-up (owner Merchant screenshot)
Owner screenshot shows 59 automatically discovered products, zero directly provided products and one not being shown. This supersedes any suggestion that zero custom-feed eligible products means zero Google listings; custom XML eligibility, Google's automatic discovery, and approved/displayed status are separate. Catalogue evidence, CMS content and Merchant Center actions are owner/Dot scope. No change to live approvals or products. Google Customer Reviews public country eligibility (https://support.google.com/merchants/answer/14629803) does not list Pakistan; integration setup UI alone is not proof of eligibility. Keep survey and badge inactive, transmit no checkout PII to Google Customer Reviews until account-specific Pakistan support and agreement are confirmed. Existing delivered-order verified reviews remain unchanged. The current receipt is rendered in checkout; a dedicated secure confirmation route and accurate delivery-date calculation would be prerequisites if eligibility changes. Optional GTIN must be verified. No fabricated ratings. Added deterministic retry exhaustion/replay tests and optional isolated desktop/mobile Quick Shop → COD/response loss → tracking browser regression; exact candidate runtime acceptance remains pending. Do not install Chromium on the shared VPS. No new migrations or dependencies.


### 16 December: exact live release and notification cutover
Web health now includes the actual native process release SHA, derived from its working directory (null outside a native release), without exposing a filesystem path. Native promotion compares the loopback and public health SHA and both service process directories with the verified candidate. Notification timer remains stopped during core acceptance; an undrained old worker prevents the application switch. A timer failure after core acceptance reports a nonzero result with the healthy application retained rather than risking a rollback during email delivery. Added eight pure release revision assertions to the existing isolated runner. No new migrations, external integration activation or production changes. Full frozen install, app builds, DB/HTTP/browser tests and deployment drill of the combined candidate remain mandatory.

### 19 December — Guide CMS continuation
One additive migration 20261219000000_guides, guarded by explicit --apply-additive in the native release path. Existing slugs immutable; no existing migration, catalogue or production order edits. The owner edits drafts in Admin → Guides; save leaves the published snapshot unchanged; publish updates public discovery immediately, unpublish/archive remove it, restore returns an unpublished draft. Existing public article credits remain organisational; unresolved personal credits and actual photo provenance are owner evidence, not fabricated. Publication regression covers actual routes and both sitemaps using local fixtures. Browser QA, Search Console and field metrics remain separate.

### Search publication and catalogue editorial follow-up — 2026-12-22

- Extend the existing owner CMS with page-level search drafts, previews, revision snapshots, approved internal links, safe self-canonicals, indexing controls and legacy redirects. Keep product editing in Products and preserve catalogue identities.
- Add optional product headings, comparison sections, FAQs, media descriptions and verified shade notes. Keep Merchant approval and external identifiers separate from internal SKUs.
- Synchronise published indexing decisions and modification dates with sitemaps and eligible feeds. Preserve the author profile and guide publication workflow from PR #11.
- Classify consented referral traffic from recognised search and AI referrers. Existing checkout and purchase tracking remain unchanged.
- Owner/Dot must verify actual product evidence, titles, live feeds, Search Console, GA4, browser performance and production checkout after release. No ranking or Merchant approval is implied.

# AGENTS.md — Éclat by Tuba

## Non-negotiable

1. Soft Gloss Pastel only (DESIGN_TOKENS.md).
2. Plus Jakarta Sans only — no second font.
3. Surgical edits — fix existing files; do not spawn parallel style/logic files.
4. **No plan-file sprawl:** Do not create new markdown plans (SEO plans, phase notes, etc.). Put all phase requirements in **docs/PROJECT_PLAN.md** under that phase. Allowed docs: PROJECT_PLAN, PHASES_STATUS, HISTORY, AGENTS, DESIGN_TOKENS, PRODUCTS_CATALOG.
5. Log every change in HISTORY.md.
6. Reviews require an actual delivered order association. Buyers enter the order email on the product page; the server finds the eligible purchase and requires a single-use emailed code before accepting a review. No manual order number is needed. Preserve old legitimate reviews. No fake ratings or independent certification claims.
7. No invented products beyond catalog + owner-approved (e.g. Kiko).
8. Mobile-first; justify load cost of every addition.
9. Work on GitHub repo as source of truth when owner requires repo-only.
10. Shipping fact: All Pakistan · COD · **Rs 250**.
11. Read PROJECT_PLAN current phase + PHASES_STATUS before coding.
12. Secrets never on client.
13. Soft Gloss + single font + verified reviews = path forward.

2026-12-08 owner override: launch-critical COD only, PostgreSQL and persistent VPS media; no demo orders or mock success. Existing catalogue is recovery source. Checkout disabled until stock, shipping and order/email tests verified. No DNS cutover without approval.

Owner-confirmed official WhatsApp: +92 328 4824079 for all order, return and support links. No intermediate VPS deployments; final deploy after review, tests and launch gates. Never reset stock on subsequent releases. Search/AI discovery must use factual content and approved markets only.

Owner correction 2026-12-09: 20 units per simple product AND 20 per individual shade (not 20 shared across shades). Variant parent holds no separate inventory. Initialize once, never reset on deployment.

2026-12-13 owner request: use the existing SMTP worker for email-verified, product-local reviews, explicitly credit Threezero Agency as manager on behalf of the store, and moderate genuine positive and negative feedback equally. GitHub Actions quota is exhausted; retain release gates using an owner-operated isolated Linux build and tests, not an untested live switch. Never run synthetic tests or seed against production.

Owner preference 2026-12-13: use one direct VPS pull/build/promote workflow, without redundant release archives or persistent staging deployments. Preserve the currently active site during build, use only a disposable isolated database for synthetic tests, keep previous active release for rollback, and abort when resource headroom is insufficient. Never delete production media/data or shared service files to make room.

2026-12-14 audit direction: complete the three remediation phases in order, no intermediate deployments. Never auto-approve Merchant entries or fabricate manufacturer identities, pack contents, images, identifiers or policy terms. Store verified pack manifests in existing product metadata; distinguish manufacturer sets, retailer multipacks, retailer bundles with a main item, and assortments. Evidence edits hold listings until owner approval; preserve stock, price, IDs and customer records. Local helper tests do not replace isolated full application acceptance at final release.

### Audit release safety
Follow RELEASE_HANDOFF.md. Verify the exact candidate before deployment; additive rate-limit migration requires explicit owner approval. Preserve existing orders, SMTP and Google settings. No production-ready claim without runtime and browser evidence.

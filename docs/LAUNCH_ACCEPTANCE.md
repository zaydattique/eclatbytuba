# Phase 5 / 6 launch acceptance

Do not reset owner-confirmed stock (1,460 units as of Dec 9). Existing VPS source checkout is not the active release.

- [ ] Frozen-lock build, security audit, browser checkout and protected admin tests pass on exact release SHA.
- [ ] Current Node security release installed under Eclat-only runtime; no global upgrade/reboot.
- [ ] Transfer exact CI native artifact, verify SHA256, take private backup, deploy additive migrations and switch with rollback.
- [ ] Review actual desktop and mobile storefront, logo, square product grids, shade images and delivery addresses.
- [ ] Run activate-cod.sh with exact active SHA; two actual SMTP test receipts required. Then place one controlled real owner order, check inventory decrement, order number and both outbox messages, cancel if not dispatched (restock through admin).
- [ ] Validate product photography and policy copy, secure tracking, merchant identity and delivery service. No fabricated authenticity claims or reviews.
- [ ] Owner explicitly approved public indexing before final visual/SEO release. Remove only the dedicated storefront staging X-Robots-Tag override using enable-public-indexing.py (dry run first); preserve private/admin noindex, verify actual public headers and robots. Owner will submit sitemap.xml and sitemap-images.xml separately; verify canonical and index status later.
- [ ] Phase 6: configure real Meta / GA4 credentials, validate deduplicated events, measure purchase-intent impressions and conversion; prioritize Rhode, Kiko, Glam Kit. Next 16 before Jan 31 2027. No guaranteed ranking or purchase.

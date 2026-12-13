#!/usr/bin/env bash
# Owner-authorized, title-based catalogue update. No rebuild or re-seed.
set -Eeuo pipefail
umask 077
[[ $EUID == 0 && $# == 1 ]] || { echo "Usage: root bash apply-catalogue-brands.sh /root/kiko-3d-hydra-white.jpg"; exit 1; }
src="$1"
[[ -f "$src" && ! -L "$src" ]] || exit 1
[[ "$(sha256sum "$src" | cut -d' ' -f1)" == 3576e1d1f864ed0e070f7b21c1f8fe39192ddf2af107bb9d21cf138a5a0e4593 ]] || { echo "Unexpected image bytes"; exit 1; }
exec 9>/run/lock/eclat-vps-build.lock
flock -n 9 || { echo "Eclat release running; no changes made"; exit 1; }
systemctl is-active --quiet eclat-web
systemctl is-active --quiet eclat-admin
media=/srv/eclatbytuba/media/public/uploads
[[ -d "$media" && ! -L "$media" && "$(realpath "$media")" == "$media" ]] || exit 1
name=kiko-3d-hydra-white-3576e1d1.jpg
url="https://eclatbytuba.store/media/uploads/$name"
dest="$media/$name"
backup=$(mktemp /var/backups/eclatbytuba/catalogue-fields.XXXXXX.json)
# Retain just the affected catalogue fields, not a duplicate database/release.
runuser -u postgres -- psql -XAt -v ON_ERROR_STOP=1 -d eclatbytuba -c "SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'slug',slug,'name',name,'metadata',metadata,'images',images,'updatedAt',\"updatedAt\")),'[]'::jsonb) FROM products WHERE \"isActive\";" > "$backup"
test -s "$backup"
created=0
if [[ -e "$dest" || -L "$dest" ]]; then
  [[ -f "$dest" && ! -L "$dest" && "$(sha256sum "$dest" | cut -d' ' -f1)" == "$(sha256sum "$src" | cut -d' ' -f1)" ]] || exit 1
else
  install -o eclat -g eclat -m 0644 "$src" "$dest"
  created=1
fi
if ! curl -fsS --max-time 20 "$url" | sha256sum | grep -q '^3576e1d1f864ed0e070f7b21c1f8fe39192ddf2af107bb9d21cf138a5a0e4593 '; then
  if ((created)); then rm -f -- "$dest"; fi
  echo "Public image delivery failed; no catalogue updates made"; exit 1
fi
if ! runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -v image_url="$url" -d eclatbytuba <<'SQL'
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
CREATE TEMP TABLE brand_map(slug text PRIMARY KEY, brand text NOT NULL) ON COMMIT DROP;
INSERT INTO brand_map VALUES
('eclat-everyday-glam-kit','Éclat'),
('anylady-eyeshadow-blush-lip-gloss-palette','Anylady'),
('3-givenchy-rouge-grain-lipstick-set','Givenchy'),
('4-rhode-lip-peptide','Rhode'),
('mocallure-12-shade-matte-liquid-lipstick-set','Mocallure'),
('5-trendy-nail-paints-bundle-eclat-nail-deal','Éclat'),
('givenchy-matte-lipstick-nude','Givenchy'),
('miss-betty-you-love-chain-lip-gloss','Miss Betty'),
('kiss-beauty-charm-eyeliner','Kiss Beauty'),
('superline-shining-glitter-liquid-liner-by-lonly-beauty','L''Only Beauty'),
('medora-matte-lipstick','Medora'),
('j-j-model-lip-gloss','J.J Model'),
('mocallure-5-in-1-notebook-palette','Mocallure'),
('miss-rose-primer','Miss Rose'),
('huda-beauty-lipstick','Huda Beauty'),
('lareen-eyeshades','Lareen'),
('mtk-perfection-6-in-1-dry-eyeliner-kit','MTK Perfection'),
('mocallure-eyeshades','Mocallure'),
('miss-rose-makeup-fixer','Miss Rose'),
('miss-rose-mascara','Miss Rose'),
('st-london-eye-lashes','ST London'),
('rhode-lip-tint','Rhode'),
('hudamoji-glitter','Hudamoji'),
('she-glam-foundation','She Glam'),
('she-glam-tint','She Glam'),
('miss-rose-long-lasting-concealer','Miss Rose'),
('miss-rose-liquid-concealer','Miss Rose'),
('flormar-pencil','Flormar'),
('huxia-beauty-lip-pencil','Huxia Beauty'),
('frs-2-in-1-eyeliner','FRS'),
('xqm-bb-cream','XQM'),
('miss-rose-eyebrow-powder-cream-kit','Miss Rose'),
('miss-rose-bb-cream','Miss Rose'),
('hey-girl-lipstick-pack-of-4','Hey Girl'),
('emelie-foundation','Emelie'),
('miss-rose-foundation-air-brush','Miss Rose'),
('miss-rose-liner','Miss Rose'),
('emelie-matte-compact-powder','Emelie'),
('emelie-double-wear-face-powder','Emelie'),
('msyaho-highlighter-blusher','Msyaho'),
('anylady-glam-18-color-eyeshadow-palette','Anylady'),
('kiko-3d-hydra-lipgloss','Kiko');
-- Only fill a missing brand on a known slug whose current title contains it.
-- Existing confirmed identity, photos, GTIN/MPN and approvals remain unchanged.
WITH changed AS (
 UPDATE products p SET metadata=jsonb_set(coalesce(p.metadata,'{}'::jsonb),'{brand}',to_jsonb(m.brand)), "updatedAt"=now()
 FROM brand_map m WHERE p.slug=m.slug AND p."isActive" AND strpos(lower(p.name),lower(m.brand))>0
 AND (p.metadata IS NULL OR jsonb_typeof(p.metadata)='object')
 AND coalesce(btrim(p.metadata->>'brand'),'')=''
 RETURNING p.slug
) SELECT count(*) AS brand_fields_filled FROM changed;
DO $$ BEGIN
 IF (SELECT count(*) FROM products WHERE slug='kiko-3d-hydra-lipgloss' AND "isActive") <> 1 THEN RAISE EXCEPTION 'Expected one active Kiko product'; END IF;
END $$;
-- Set the requested AI-edited image as the primary general product image only.
-- Do not reuse it as the photo of every shade or attest to physical authenticity.
UPDATE products SET images=ARRAY[:'image_url'] || array_remove(images, :'image_url'),
 metadata=jsonb_set(jsonb_set(jsonb_set(coalesce(metadata,'{}'::jsonb),'{discoveryApproved}','false'::jsonb),'{merchant}',coalesce(CASE WHEN jsonb_typeof(metadata->'merchant')='object' THEN metadata->'merchant' END,'{}'::jsonb)||'{"approved":false}'::jsonb),'{primaryImageSource}','"AI-edited owner-supplied reference"'::jsonb),
 "updatedAt"=now()
 WHERE slug='kiko-3d-hydra-lipgloss' AND "isActive" AND (images[1] IS DISTINCT FROM :'image_url');
SELECT slug,metadata->>'brand' AS brand,images[1] AS primary_image FROM products WHERE slug='kiko-3d-hydra-lipgloss';
SELECT count(*) AS active_products, count(*) FILTER (WHERE coalesce(btrim(metadata->>'brand'),'')<>'') AS with_brand, count(*) FILTER (WHERE coalesce(btrim(metadata->>'brand'),'')='') AS without_brand FROM products WHERE "isActive";
SELECT slug, name FROM products WHERE "isActive" AND coalesce(btrim(metadata->>'brand'),'')='' ORDER BY slug;
COMMIT;
SQL
then
  if ((created)); then rm -f -- "$dest"; fi
  echo "Catalogue transaction failed. Snapshot retained at $backup"; exit 1
fi
echo "Catalogue fields updated. Private pre-update snapshot: $backup"
echo "No prices, stock, orders or shade photos changed. No rebuild required."
echo "Merchant approval remains separate from a title-derived brand."
python3 "$(dirname "$0")/../../scripts/merchant-feed-check.py" || true

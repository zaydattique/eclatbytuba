#!/usr/bin/env bash
# Owner-approved title-based brand backfill, independent of image upload.
set -Eeuo pipefail
umask 077
[[ $EUID == 0 && $# == 0 ]] || exit 1
exec 9>/run/lock/eclat-vps-build.lock
flock -n 9 || { echo "Eclat release running; no changes made"; exit 1; }
systemctl is-active --quiet eclat-web
systemctl is-active --quiet eclat-admin
backup=$(mktemp /var/backups/eclatbytuba/brand-fields.XXXXXX.json)
runuser -u postgres -- psql -XAt -v ON_ERROR_STOP=1 -d eclatbytuba -c "SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'slug',slug,'brand',metadata->'brand','updatedAt',\"updatedAt\")),'[]'::jsonb) FROM products WHERE \"isActive\";" > "$backup"
test -s "$backup"
runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -d eclatbytuba <<'SQL'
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

SELECT count(*) AS active_products, count(*) FILTER (WHERE coalesce(btrim(metadata->>'brand'),'')<>'') AS with_brand FROM products WHERE "isActive";
COMMIT;
SQL
echo "Title-derived brands saved; existing values preserved. Private snapshot: $backup"
echo "No photo/identifier approval inferred. No build required."

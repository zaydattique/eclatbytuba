\set ON_ERROR_STOP on
-- Owner confirmed 20 per simple product AND per individual shade, 2026-12-09.
-- Explicit one-time operation; abort if orders, stock or prior initialization exist.
BEGIN;
SET LOCAL lock_timeout = '5s';
LOCK TABLE orders, products, product_variants, settings IN SHARE ROW EXCLUSIVE MODE;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM settings WHERE key LIKE 'launch_inventory_20_owner_confirmed_v1%') THEN
    RAISE EXCEPTION 'Launch stock already initialized; use admin inventory for adjustments';
  END IF;
  IF EXISTS (SELECT 1 FROM orders) OR EXISTS (SELECT 1 FROM products WHERE inventory <> 0) OR EXISTS (SELECT 1 FROM product_variants WHERE inventory <> 0) THEN
    RAISE EXCEPTION 'Existing orders or inventory found; no changes applied';
  END IF;
  IF (SELECT count(*) FROM products) <> 68 OR EXISTS (SELECT 1 FROM products WHERE NOT "isActive" OR NOT "trackInventory")
    OR (SELECT count(*) FROM product_variants) <> 6
    OR EXISTS (SELECT 1 FROM product_variants v JOIN products p ON p.id = v."productId" WHERE NOT v."isActive" OR p.slug <> 'kiko-3d-hydra-lipgloss')
    OR (SELECT count(DISTINCT name) FROM product_variants WHERE name IN ('01 Clear','05 Pearly Pink','11 Golden Red','12 Pearly Amaryllis Red','17 Pearly Mauve','21 Brun Rose')) <> 6
  THEN RAISE EXCEPTION 'Catalogue differs from owner-confirmed snapshot; no changes applied'; END IF;
END $$;
UPDATE products p SET inventory = 20, "updatedAt" = CURRENT_TIMESTAMP WHERE NOT EXISTS (SELECT 1 FROM product_variants v WHERE v."productId" = p.id);
UPDATE product_variants SET inventory = 20, "updatedAt" = CURRENT_TIMESTAMP;
INSERT INTO settings (id,key,value,"updatedAt") VALUES ('launch-stock-owner-confirmed-v1','launch_inventory_20_owner_confirmed_v1',jsonb_build_object('piecesPerSimpleProduct',20,'piecesPerShade',20,'appliedAt',CURRENT_TIMESTAMP),CURRENT_TIMESTAMP);
SELECT (SELECT count(*) FROM products WHERE inventory=20) AS simple_products, (SELECT count(*) FROM product_variants WHERE inventory=20) AS shades, (SELECT sum(inventory) FROM products)+(SELECT sum(inventory) FROM product_variants) AS total_sellable_units;
COMMIT;

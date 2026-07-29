ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS price_pf NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS price_pj NUMERIC(12,2);

UPDATE public.products
SET
  price_pf = COALESCE(price_pf, price),
  price_pj = COALESCE(price_pj, price)
WHERE price_pf IS NULL OR price_pj IS NULL;

ALTER TABLE public.products
  ALTER COLUMN price_pf SET NOT NULL,
  ALTER COLUMN price_pj SET NOT NULL,
  DROP CONSTRAINT IF EXISTS products_price_positive_for_active,
  DROP CONSTRAINT IF EXISTS products_pf_pj_prices_positive_for_active,
  DROP CONSTRAINT IF EXISTS products_image_required_for_active;

ALTER TABLE public.products
  ADD CONSTRAINT products_pf_pj_prices_positive_for_active
    CHECK (active = false OR (price_pf > 0 AND price_pj > 0));

NOTIFY pgrst, 'reload schema';

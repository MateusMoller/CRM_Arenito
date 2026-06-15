ALTER TABLE public.customers
  ADD COLUMN freight_estimate NUMERIC(12,2),
  ADD COLUMN freight_notes TEXT,
  ADD COLUMN freight_updated_at TIMESTAMPTZ,
  ADD CONSTRAINT customers_freight_estimate_positive
    CHECK (freight_estimate IS NULL OR freight_estimate > 0);

CREATE OR REPLACE FUNCTION public.set_customer_freight_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.freight_estimate IS NULL AND NULLIF(btrim(COALESCE(NEW.freight_notes, '')), '') IS NULL THEN
    NEW.freight_updated_at = NULL;
  ELSIF TG_OP = 'INSERT'
    OR NEW.freight_estimate IS DISTINCT FROM OLD.freight_estimate
    OR NEW.freight_notes IS DISTINCT FROM OLD.freight_notes THEN
    NEW.freight_updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_customers_freight_updated
BEFORE INSERT OR UPDATE OF freight_estimate, freight_notes ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.set_customer_freight_updated_at();

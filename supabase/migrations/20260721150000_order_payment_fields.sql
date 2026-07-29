ALTER TABLE public.orders
  ADD COLUMN payment_method TEXT,
  ADD COLUMN payment_paid BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN payment_updated_at TIMESTAMPTZ,
  ADD CONSTRAINT orders_paid_requires_payment_method
    CHECK (
      payment_paid = false
      OR NULLIF(btrim(COALESCE(payment_method, '')), '') IS NOT NULL
    );

CREATE INDEX orders_payment_paid_idx ON public.orders(payment_paid);

CREATE OR REPLACE FUNCTION public.set_order_payment_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.payment_paid = true OR NULLIF(btrim(COALESCE(NEW.payment_method, '')), '') IS NOT NULL THEN
      NEW.payment_updated_at = now();
    END IF;
  ELSIF NEW.payment_paid IS DISTINCT FROM OLD.payment_paid
    OR NEW.payment_method IS DISTINCT FROM OLD.payment_method THEN
    NEW.payment_updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_payment_updated
BEFORE INSERT OR UPDATE OF payment_method, payment_paid ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_order_payment_updated_at();

ALTER TABLE public.orders
  ALTER COLUMN freight_amount DROP NOT NULL,
  ALTER COLUMN freight_amount DROP DEFAULT,
  DROP CONSTRAINT IF EXISTS orders_freight_amount_non_negative;

UPDATE public.orders
SET freight_amount = NULL
WHERE freight_amount = 0;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_freight_amount_non_negative
    CHECK (freight_amount IS NULL OR freight_amount >= 0);

CREATE OR REPLACE FUNCTION public.update_order_total_from_freight()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.total := GREATEST(
    0,
    OLD.total
      - COALESCE(OLD.freight_amount, 0)
      + COALESCE(NEW.freight_amount, 0)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_freight_total ON public.orders;
CREATE TRIGGER trg_orders_freight_total
BEFORE UPDATE OF freight_amount ON public.orders
FOR EACH ROW
WHEN (OLD.freight_amount IS DISTINCT FROM NEW.freight_amount)
EXECUTE FUNCTION public.update_order_total_from_freight();

CREATE OR REPLACE FUNCTION public.require_order_freight_on_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'entregue'
    AND OLD.status IS DISTINCT FROM NEW.status
    AND NEW.freight_amount IS NULL THEN
    RAISE EXCEPTION 'Informe o frete do pedido antes de concluir a entrega';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_require_freight ON public.orders;
CREATE TRIGGER trg_orders_require_freight
BEFORE UPDATE OF status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.require_order_freight_on_delivery();

NOTIFY pgrst, 'reload schema';

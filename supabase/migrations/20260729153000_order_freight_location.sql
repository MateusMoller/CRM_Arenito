ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS freight_location TEXT;

CREATE OR REPLACE FUNCTION public.require_order_freight_on_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'entregue'
    AND OLD.status IS DISTINCT FROM NEW.status
    AND (
      NEW.freight_amount IS NULL
      OR NULLIF(BTRIM(COALESCE(NEW.freight_location, '')), '') IS NULL
    ) THEN
    RAISE EXCEPTION 'Informe o valor e a localizacao do frete antes de concluir a entrega';
  END IF;
  RETURN NEW;
END;
$$;

NOTIFY pgrst, 'reload schema';

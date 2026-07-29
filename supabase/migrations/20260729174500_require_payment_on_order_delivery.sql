CREATE OR REPLACE FUNCTION public.require_order_payment_on_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'entregue'
    AND OLD.status IS DISTINCT FROM NEW.status
    AND NEW.payment_paid IS NOT TRUE THEN
    RAISE EXCEPTION 'Confirme o pagamento do pedido antes de concluir a entrega';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_require_payment
  ON public.orders;

CREATE TRIGGER trg_orders_require_payment
BEFORE UPDATE OF status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.require_order_payment_on_delivery();

NOTIFY pgrst, 'reload schema';

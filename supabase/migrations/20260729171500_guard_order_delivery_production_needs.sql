CREATE OR REPLACE FUNCTION public.get_order_item_reserved_stock(
  p_order_item_id UUID,
  p_quantity INTEGER
) RETURNS INTEGER
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT LEAST(p_quantity, COALESCE(oi.stock_reserved_qty, 0))
  FROM public.order_items oi
  WHERE oi.id = p_order_item_id;
$$;

CREATE OR REPLACE FUNCTION public.require_order_production_ready_on_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'entregue'
    AND OLD.status IS DISTINCT FROM NEW.status
    AND EXISTS (
      SELECT 1
      FROM public.order_items oi
      WHERE oi.order_id = NEW.id
        AND (
          oi.stock_reserved_qty
          + COALESCE((
              SELECT SUM(pr.allocated_qty)
              FROM public.production_reservations pr
              WHERE pr.order_item_id = oi.id
                AND pr.status IN ('ready_for_delivery', 'partially_fulfilled')
            ), 0)
        ) < oi.quantity
    ) THEN
    RAISE EXCEPTION 'Existem itens com necessidade de producao pendente';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_require_production_ready ON public.orders;
CREATE TRIGGER trg_orders_require_production_ready
BEFORE UPDATE OF status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.require_order_production_ready_on_delivery();

NOTIFY pgrst, 'reload schema';

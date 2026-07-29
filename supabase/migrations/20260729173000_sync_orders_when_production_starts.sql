CREATE OR REPLACE FUNCTION public.sync_linked_orders_when_production_starts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.stage = 'planejado'
    AND NEW.stage <> 'planejado'
    AND NEW.status NOT IN ('completed', 'cancelled') THEN
    UPDATE public.orders o
    SET status = 'produzindo'
    WHERE o.status IN ('em_espera', 'preparando')
      AND EXISTS (
        SELECT 1
        FROM public.order_items oi
        JOIN public.production_reservations pr
          ON pr.order_item_id = oi.id
        WHERE oi.order_id = o.id
          AND pr.production_order_id = NEW.id
          AND pr.status NOT IN ('released', 'cancelled')
      );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_production_start_sync_orders
  ON public.production_orders;

CREATE TRIGGER trg_production_start_sync_orders
AFTER UPDATE OF stage ON public.production_orders
FOR EACH ROW
EXECUTE FUNCTION public.sync_linked_orders_when_production_starts();

NOTIFY pgrst, 'reload schema';

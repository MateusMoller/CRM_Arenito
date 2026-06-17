CREATE OR REPLACE FUNCTION public.get_order_item_reserved_stock(
  p_order_item_id UUID,
  p_quantity INTEGER
) RETURNS INTEGER
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT GREATEST(
    0,
    p_quantity
      - COALESCE(
          (
            SELECT SUM(pr.quantity)
            FROM public.production_reservations pr
            WHERE pr.order_item_id = p_order_item_id
              AND pr.status IN ('reserved', 'ready_for_delivery', 'partially_fulfilled')
          ),
          0
        )
      + COALESCE(
          (
            SELECT SUM(pr.allocated_qty)
            FROM public.production_reservations pr
            WHERE pr.order_item_id = p_order_item_id
              AND pr.status IN ('ready_for_delivery', 'partially_fulfilled', 'fulfilled')
          ),
          0
        )
  );
$$;

CREATE OR REPLACE FUNCTION public.reserve_stock_on_item() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ord_status public.order_status;
  order_creator UUID;
  available_qty INTEGER;
  stock_reserved_qty INTEGER;
  production_qty INTEGER;
  created_production_order_id UUID;
BEGIN
  SELECT status, created_by
    INTO ord_status, order_creator
    FROM public.orders
    WHERE id = NEW.order_id;

  IF ord_status IN ('entregue','cancelado') THEN
    RAISE EXCEPTION 'Pedido finalizado; nao e possivel adicionar itens';
  END IF;

  SELECT GREATEST(0, stock_qty - reserved_qty)
    INTO available_qty
    FROM public.products
    WHERE id = NEW.product_id
    FOR UPDATE;

  stock_reserved_qty := LEAST(COALESCE(available_qty, 0), NEW.quantity);
  production_qty := NEW.quantity - stock_reserved_qty;

  IF stock_reserved_qty > 0 THEN
    UPDATE public.products
      SET reserved_qty = reserved_qty + stock_reserved_qty
      WHERE id = NEW.product_id;
  END IF;

  UPDATE public.orders
    SET total = total + (NEW.quantity * NEW.unit_price)
    WHERE id = NEW.order_id;

  IF production_qty > 0 THEN
    INSERT INTO public.production_orders (
      product_id,
      planned_qty,
      stage,
      status,
      notes,
      created_by
    )
    VALUES (
      NEW.product_id,
      production_qty,
      'planejado',
      'scheduled',
      'Criada automaticamente pela falta de estoque no pedido #' || LEFT(NEW.order_id::TEXT, 8),
      order_creator
    )
    RETURNING id INTO created_production_order_id;

    INSERT INTO public.production_reservations (
      production_order_id,
      order_item_id,
      quantity,
      pending_qty,
      status,
      created_by
    )
    VALUES (
      created_production_order_id,
      NEW.id,
      production_qty,
      production_qty,
      'reserved',
      order_creator
    );

    INSERT INTO public.production_events (
      production_order_id,
      event_type,
      quantity,
      notes,
      created_by
    )
    VALUES (
      created_production_order_id,
      'created',
      production_qty,
      'Ordem criada automaticamente para atender saldo faltante do pedido.',
      order_creator
    );
  END IF;

  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.release_stock_on_item_delete() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ord_status public.order_status;
  reserved_stock_qty INTEGER;
BEGIN
  SELECT status INTO ord_status FROM public.orders WHERE id = OLD.order_id;

  IF ord_status NOT IN ('entregue','cancelado') THEN
    reserved_stock_qty := public.get_order_item_reserved_stock(OLD.id, OLD.quantity);

    UPDATE public.products
      SET reserved_qty = GREATEST(0, reserved_qty - reserved_stock_qty)
      WHERE id = OLD.product_id;

    UPDATE public.orders
      SET total = GREATEST(0, total - (OLD.quantity * OLD.unit_price))
      WHERE id = OLD.order_id;
  END IF;

  UPDATE public.production_reservations
    SET status = 'released',
        pending_qty = GREATEST(0, quantity - allocated_qty)
    WHERE order_item_id = OLD.id
      AND status IN ('reserved', 'ready_for_delivery', 'partially_fulfilled');

  RETURN OLD;
END; $$;

CREATE OR REPLACE FUNCTION public.handle_order_status_change() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r RECORD;
  reserved_stock_qty INTEGER;
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;

  IF NEW.status = 'entregue' AND OLD.status NOT IN ('entregue','cancelado') THEN
    FOR r IN
      SELECT oi.id AS order_item_id, oi.product_id, oi.quantity
      FROM public.order_items oi
      WHERE oi.order_id = NEW.id
    LOOP
      UPDATE public.products
        SET stock_qty = GREATEST(0, stock_qty - r.quantity),
            reserved_qty = GREATEST(0, reserved_qty - r.quantity)
        WHERE id = r.product_id;

      UPDATE public.production_reservations
        SET status = 'fulfilled',
            pending_qty = 0
        WHERE order_item_id = r.order_item_id
          AND status IN ('ready_for_delivery', 'partially_fulfilled');
    END LOOP;
  END IF;

  IF NEW.status = 'cancelado' AND OLD.status NOT IN ('entregue','cancelado') THEN
    FOR r IN
      SELECT oi.id AS order_item_id, oi.product_id, oi.quantity
      FROM public.order_items oi
      WHERE oi.order_id = NEW.id
    LOOP
      reserved_stock_qty := public.get_order_item_reserved_stock(r.order_item_id, r.quantity);

      UPDATE public.products
        SET reserved_qty = GREATEST(0, reserved_qty - reserved_stock_qty)
        WHERE id = r.product_id;

      UPDATE public.production_reservations
        SET status = 'released',
            pending_qty = GREATEST(0, quantity - allocated_qty)
        WHERE order_item_id = r.order_item_id
          AND status IN ('reserved', 'ready_for_delivery', 'partially_fulfilled');
    END LOOP;
  END IF;

  RETURN NEW;
END; $$;

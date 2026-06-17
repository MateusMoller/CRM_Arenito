CREATE TYPE public.production_stage AS ENUM ('planejado', 'em_producao', 'acabamento', 'pronto');
CREATE TYPE public.production_status AS ENUM ('draft', 'scheduled', 'in_progress', 'completed', 'cancelled');
CREATE TYPE public.production_reservation_status AS ENUM (
  'reserved',
  'ready_for_delivery',
  'partially_fulfilled',
  'fulfilled',
  'released',
  'cancelled'
);
CREATE TYPE public.production_event_type AS ENUM (
  'created',
  'reserved',
  'stage_changed',
  'completed',
  'surplus_added',
  'ready_for_delivery',
  'partial_fulfillment',
  'fulfilled',
  'released',
  'cancelled',
  'adjusted'
);
CREATE TYPE public.stock_movement_type AS ENUM (
  'production_surplus_in',
  'stock_replenishment_in',
  'customer_fulfillment_out',
  'reservation_release',
  'partial_fulfillment',
  'manual_adjustment'
);

CREATE TABLE public.production_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  planned_qty INTEGER NOT NULL CHECK (planned_qty > 0),
  produced_qty INTEGER CHECK (produced_qty IS NULL OR produced_qty >= 0),
  allocated_customer_qty INTEGER NOT NULL DEFAULT 0 CHECK (allocated_customer_qty >= 0),
  surplus_qty INTEGER NOT NULL DEFAULT 0 CHECK (surplus_qty >= 0),
  stage public.production_stage NOT NULL DEFAULT 'planejado',
  status public.production_status NOT NULL DEFAULT 'draft',
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  completed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.production_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  production_order_id UUID NOT NULL REFERENCES public.production_orders(id) ON DELETE CASCADE,
  order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  allocated_qty INTEGER NOT NULL DEFAULT 0 CHECK (allocated_qty >= 0),
  pending_qty INTEGER NOT NULL DEFAULT 0 CHECK (pending_qty >= 0),
  status public.production_reservation_status NOT NULL DEFAULT 'reserved',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT production_reservations_allocated_lte_quantity CHECK (allocated_qty <= quantity),
  CONSTRAINT production_reservations_pending_lte_quantity CHECK (pending_qty <= quantity)
);

CREATE TABLE public.production_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  production_order_id UUID NOT NULL REFERENCES public.production_orders(id) ON DELETE CASCADE,
  reservation_id UUID REFERENCES public.production_reservations(id) ON DELETE SET NULL,
  event_type public.production_event_type NOT NULL,
  quantity INTEGER CHECK (quantity IS NULL OR quantity >= 0),
  from_value TEXT,
  to_value TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  production_order_id UUID REFERENCES public.production_orders(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  movement_type public.stock_movement_type NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  stock_delta INTEGER NOT NULL DEFAULT 0,
  reserved_delta INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT stock_movements_business_source CHECK (
    production_order_id IS NOT NULL OR order_id IS NOT NULL OR order_item_id IS NOT NULL OR btrim(COALESCE(notes, '')) <> ''
  )
);

CREATE INDEX production_orders_product_idx ON public.production_orders(product_id);
CREATE INDEX production_orders_stage_idx ON public.production_orders(stage);
CREATE INDEX production_orders_status_idx ON public.production_orders(status);
CREATE INDEX production_reservations_order_idx ON public.production_reservations(production_order_id);
CREATE INDEX production_reservations_item_idx ON public.production_reservations(order_item_id);
CREATE INDEX production_reservations_status_idx ON public.production_reservations(status);
CREATE INDEX production_events_order_idx ON public.production_events(production_order_id, created_at DESC);
CREATE INDEX stock_movements_product_idx ON public.stock_movements(product_id, created_at DESC);
CREATE UNIQUE INDEX stock_movements_completion_once_idx
  ON public.stock_movements(production_order_id, movement_type)
  WHERE production_order_id IS NOT NULL
    AND movement_type IN ('production_surplus_in', 'stock_replenishment_in');

GRANT SELECT, INSERT, UPDATE ON public.production_orders TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.production_reservations TO authenticated;
GRANT SELECT, INSERT ON public.production_events TO authenticated;
GRANT SELECT, INSERT ON public.stock_movements TO authenticated;
GRANT ALL ON public.production_orders TO service_role;
GRANT ALL ON public.production_reservations TO service_role;
GRANT ALL ON public.production_events TO service_role;
GRANT ALL ON public.stock_movements TO service_role;

ALTER TABLE public.production_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "production orders select authenticated"
ON public.production_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "production orders insert admin"
ON public.production_orders FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
CREATE POLICY "production orders update authenticated guarded"
ON public.production_orders FOR UPDATE TO authenticated
USING (app_private.is_admin() OR (status IN ('scheduled', 'in_progress') AND completed_at IS NULL))
WITH CHECK (app_private.is_admin() OR (status IN ('scheduled', 'in_progress') AND completed_at IS NULL));

CREATE POLICY "production reservations select authenticated"
ON public.production_reservations FOR SELECT TO authenticated USING (true);
CREATE POLICY "production reservations insert admin"
ON public.production_reservations FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
CREATE POLICY "production reservations update admin"
ON public.production_reservations FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());

CREATE POLICY "production events select authenticated"
ON public.production_events FOR SELECT TO authenticated USING (true);
CREATE POLICY "production events insert authenticated"
ON public.production_events FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "stock movements select authenticated"
ON public.stock_movements FOR SELECT TO authenticated USING (true);
CREATE POLICY "stock movements insert admin"
ON public.stock_movements FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());

CREATE TRIGGER trg_production_orders_updated
BEFORE UPDATE ON public.production_orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_production_reservations_updated
BEFORE UPDATE ON public.production_reservations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.reserve_stock_on_item() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ord_status public.order_status;
BEGIN
  SELECT status INTO ord_status FROM public.orders WHERE id = NEW.order_id;
  IF ord_status IN ('entregue','cancelado') THEN
    RAISE EXCEPTION 'Pedido finalizado; nao e possivel adicionar itens';
  END IF;
  UPDATE public.orders SET total = total + (NEW.quantity * NEW.unit_price) WHERE id = NEW.order_id;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.release_stock_on_item_delete() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ord_status public.order_status;
BEGIN
  SELECT status INTO ord_status FROM public.orders WHERE id = OLD.order_id;
  IF ord_status NOT IN ('entregue','cancelado') THEN
    UPDATE public.orders SET total = GREATEST(0, total - (OLD.quantity * OLD.unit_price)) WHERE id = OLD.order_id;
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
DECLARE r RECORD;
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
      UPDATE public.products SET reserved_qty = GREATEST(0, reserved_qty - r.quantity) WHERE id = r.product_id;
      UPDATE public.production_reservations
        SET status = 'released',
            pending_qty = GREATEST(0, quantity - allocated_qty)
        WHERE order_item_id = r.order_item_id
          AND status IN ('reserved', 'ready_for_delivery', 'partially_fulfilled');
    END LOOP;
  END IF;

  RETURN NEW;
END; $$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.production_orders;

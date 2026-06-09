
-- ENUM status do pedido
CREATE TYPE public.order_status AS ENUM ('em_espera','preparando','produzindo','pronto','entregue','cancelado');

-- CLIENTES
CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX customers_phone_unique ON public.customers(phone) WHERE phone IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth all customers" ON public.customers FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- PRODUTOS
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  sku TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  stock_qty INTEGER NOT NULL DEFAULT 0,
  reserved_qty INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT stock_non_negative CHECK (stock_qty >= 0 AND reserved_qty >= 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth all products" ON public.products FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- PEDIDOS
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  status public.order_status NOT NULL DEFAULT 'em_espera',
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX orders_customer_idx ON public.orders(customer_id);
CREATE INDEX orders_status_idx ON public.orders(status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth all orders" ON public.orders FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ITENS DO PEDIDO
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX order_items_order_idx ON public.order_items(order_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth all order_items" ON public.order_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- CONVERSAS (whatsapp)
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  phone TEXT NOT NULL UNIQUE,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX conversations_last_idx ON public.conversations(last_message_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth all conversations" ON public.conversations FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- MENSAGENS
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('in','out')),
  body TEXT NOT NULL,
  external_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX messages_conv_idx ON public.messages(conversation_id, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth all messages" ON public.messages FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Reservar estoque ao inserir item (se pedido ativo)
CREATE OR REPLACE FUNCTION public.reserve_stock_on_item() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ord_status public.order_status;
  avail INTEGER;
BEGIN
  SELECT status INTO ord_status FROM public.orders WHERE id = NEW.order_id;
  IF ord_status IN ('entregue','cancelado') THEN
    RAISE EXCEPTION 'Pedido finalizado; não é possível adicionar itens';
  END IF;
  SELECT (stock_qty - reserved_qty) INTO avail FROM public.products WHERE id = NEW.product_id FOR UPDATE;
  IF avail < NEW.quantity THEN
    RAISE EXCEPTION 'Estoque insuficiente. Disponível: %, solicitado: %', avail, NEW.quantity;
  END IF;
  UPDATE public.products SET reserved_qty = reserved_qty + NEW.quantity WHERE id = NEW.product_id;
  UPDATE public.orders SET total = total + (NEW.quantity * NEW.unit_price) WHERE id = NEW.order_id;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_item_reserve AFTER INSERT ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.reserve_stock_on_item();

-- Liberar reserva ao deletar item (se pedido ainda ativo)
CREATE OR REPLACE FUNCTION public.release_stock_on_item_delete() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ord_status public.order_status;
BEGIN
  SELECT status INTO ord_status FROM public.orders WHERE id = OLD.order_id;
  IF ord_status NOT IN ('entregue','cancelado') THEN
    UPDATE public.products SET reserved_qty = GREATEST(0, reserved_qty - OLD.quantity) WHERE id = OLD.product_id;
    UPDATE public.orders SET total = GREATEST(0, total - (OLD.quantity * OLD.unit_price)) WHERE id = OLD.order_id;
  END IF;
  RETURN OLD;
END; $$;

CREATE TRIGGER trg_item_release AFTER DELETE ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.release_stock_on_item_delete();

-- Mudança de status do pedido: ajusta estoque
CREATE OR REPLACE FUNCTION public.handle_order_status_change() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r RECORD;
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;

  -- Entregue: baixa definitiva
  IF NEW.status = 'entregue' AND OLD.status NOT IN ('entregue','cancelado') THEN
    FOR r IN SELECT product_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
      UPDATE public.products
        SET stock_qty = GREATEST(0, stock_qty - r.quantity),
            reserved_qty = GREATEST(0, reserved_qty - r.quantity)
        WHERE id = r.product_id;
    END LOOP;
  END IF;

  -- Cancelado: liberar reserva
  IF NEW.status = 'cancelado' AND OLD.status NOT IN ('entregue','cancelado') THEN
    FOR r IN SELECT product_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
      UPDATE public.products SET reserved_qty = GREATEST(0, reserved_qty - r.quantity) WHERE id = r.product_id;
    END LOOP;
  END IF;

  -- Reabrir pedido a partir de cancelado: re-reservar (se possível)
  IF OLD.status = 'cancelado' AND NEW.status NOT IN ('cancelado','entregue') THEN
    FOR r IN SELECT product_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
      UPDATE public.products SET reserved_qty = reserved_qty + r.quantity WHERE id = r.product_id;
    END LOOP;
  END IF;

  RETURN NEW;
END; $$;

CREATE TRIGGER trg_order_status AFTER UPDATE OF status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.handle_order_status_change();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;

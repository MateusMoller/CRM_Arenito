CREATE OR REPLACE FUNCTION public.adjust_inventory_stock(
  p_product_id UUID,
  p_new_quantity INTEGER,
  p_notes TEXT
) RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  current_stock INTEGER;
  current_reserved INTEGER;
  stock_change INTEGER;
BEGIN
  IF NOT app_private.is_admin() THEN
    RAISE EXCEPTION 'Somente administradores podem ajustar o estoque manualmente';
  END IF;

  IF p_new_quantity < 0 THEN
    RAISE EXCEPTION 'A quantidade de estoque nao pode ser negativa';
  END IF;

  IF NULLIF(BTRIM(COALESCE(p_notes, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Informe o motivo do ajuste manual';
  END IF;

  SELECT stock_qty, reserved_qty
    INTO current_stock, current_reserved
    FROM public.products
    WHERE id = p_product_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produto nao encontrado';
  END IF;

  IF p_new_quantity < current_reserved THEN
    RAISE EXCEPTION 'O estoque nao pode ficar abaixo da quantidade reservada (%)', current_reserved;
  END IF;

  stock_change := p_new_quantity - current_stock;
  IF stock_change = 0 THEN
    RETURN;
  END IF;

  UPDATE public.products
    SET stock_qty = p_new_quantity
    WHERE id = p_product_id;

  INSERT INTO public.stock_movements (
    product_id,
    movement_type,
    quantity,
    stock_delta,
    reserved_delta,
    notes,
    created_by
  ) VALUES (
    p_product_id,
    'manual_adjustment',
    ABS(stock_change),
    stock_change,
    0,
    BTRIM(p_notes),
    auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.adjust_inventory_stock(UUID, INTEGER, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.adjust_inventory_stock(UUID, INTEGER, TEXT) TO authenticated;

NOTIFY pgrst, 'reload schema';

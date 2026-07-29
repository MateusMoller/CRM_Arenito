REVOKE EXECUTE ON FUNCTION public.adjust_inventory_stock(UUID, INTEGER, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.adjust_inventory_stock(UUID, INTEGER, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.adjust_inventory_stock(UUID, INTEGER, TEXT) TO authenticated;

NOTIFY pgrst, 'reload schema';

# Implementation Notes: Desvincular Pedidos da Producao

## Pre-change stock reservation behavior

- Before this feature, `public.reserve_stock_on_item()` blocked `order_items` inserts when `stock_qty - reserved_qty` was lower than the requested quantity.
- Before this feature, `public.reserve_stock_on_item()` also increased `products.reserved_qty` immediately when a commercial order item was created.
- That behavior made customer orders depend on immediate stock and mixed commercial demand with physical reservation.
- The production migration replaces that trigger behavior so customer orders can be created without available stock and stock reservation is coordinated through production completion/reservation readiness.

## Migration verification

- `npx supabase migration list` showed `20260616183000` as local-only before applying.
- `npx supabase db push --linked --yes` applied `20260616183000_production_orders.sql` to the linked Supabase project.
- A second `npx supabase migration list` showed `20260616183000` present in both Local and Remote migration history.
- `npx supabase gen types --linked --lang=typescript --schema public` regenerated `src/integrations/supabase/types.ts`.
- `npx supabase db query --linked` confirmed `production_orders`, `production_reservations`, `production_events`, and `stock_movements` exist with `relrowsecurity = true`.
- `npx supabase db push --linked --yes` applied `20260617103000_auto_production_from_orders.sql` so the order item trigger now reserves available stock and creates an automatic production order for the missing quantity.

## Order entry flow

- When an order item is inserted, the database checks current available stock for the product.
- If stock is sufficient, the requested quantity is reserved in `products.reserved_qty` and no production order is created.
- If stock is partial, the available quantity is reserved immediately and a production order is created automatically for the missing quantity.
- If stock is zero, the full requested quantity becomes an automatic production order reservation.
- Manual production orders without customer reservations remain allowed; on completion, their produced quantity enters available stock.

## Authorization notes

- New production tables have RLS enabled.
- Authenticated users can read production orders, reservations, events, and stock movements.
- ADMIN-only policies guard production order creation, reservation writes, reservation updates, and stock movement inserts.
- The production UI hides create/complete actions from Colaborador users while allowing stage movement controls.

## Remaining validation notes

- Browser smoke checks still need to be run with authenticated ADMIN and Colaborador users.
- End-to-end production scenarios should be validated with real test data after confirming the target user has ADMIN role.

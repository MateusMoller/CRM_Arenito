# Quickstart: Desvincular Pedidos da Producao

## Prerequisites

- Branch `004-desvincular-producao-pedidos` checked out.
- Supabase project connected and migrations available.
- At least one ADMIN user and one Colaborador user available for validation.
- At least one customer and one active product available.

## Local Verification Commands

```powershell
npm run typecheck
npm run lint
npm run build
```

Or run the combined deploy readiness check when available:

```powershell
npm run check:deploy
```

## Database Verification

1. Create the production-order migration using the Supabase migration workflow.
2. Confirm new production tables have RLS enabled.
3. Confirm write policies restrict stock-affecting actions to ADMIN.
4. Confirm customer orders can be created without available stock.
5. Confirm existing order/item stock triggers do not double-reserve or double deduct stock after the new production reservation model is active.
6. Run migration list/check commands against the linked project before handoff.

## Primary Scenario

1. Create or select a customer.
2. Create a customer order with one item:
   - Product: item X.
   - Quantity: 50.
   - Available stock may be zero; the item must remain pending production/reservation.
3. Create a production order:
   - Product: same item X.
   - Planned quantity: 100.
4. Reserve the 50-unit customer order item inside the 100-unit production order.
5. Confirm the production card shows:
   - Planned: 100.
   - Reserved for customers: 50.
   - Expected surplus: 50.
6. Move the production order through the production board stages.
7. Confirm the customer order remains a commercial order and is not automatically marked delivered by stage movement.
8. Complete production with actual produced quantity of 100.
9. Confirm the 50-unit customer commitment is reserved/ready for delivery.
10. Deliver/fulfill the 50-unit customer commitment.
11. Confirm the remaining 50 units enter available stock exactly once.

## Stock Replenishment Scenario

1. Create a production order without linked customer orders.
2. Complete it with actual produced quantity greater than zero.
3. Confirm the entire produced quantity enters available stock exactly once.

## Insufficient Production Scenario

1. Link multiple customer order items to one production order.
2. Complete production with produced quantity lower than total reserved quantity.
3. Confirm produced quantity is allocated automatically by customer order creation order.
4. Confirm any remaining customer quantity stays pending production/reservation.

## Edge Validation

- Attempt to reserve 110 units from a 100-unit production order: must be blocked.
- Attempt to reserve one order item into two active production orders beyond its requested quantity: must be blocked.
- Complete the same production order twice: must not duplicate stock.
- Complete with produced quantity lower than reserved quantity: must allocate by customer order creation order, show shortage warning, and leave remaining quantities pending.
- Cancel a customer order item reserved in an active production order: must release the reservation and convert that quantity to expected surplus if the production order continues.
- Cancel a production order with active reservations: ADMIN confirmation and explicit release/cancel behavior required.
- Login as Colaborador and confirm stock-affecting actions are unavailable or blocked.

## Browser Smoke Checks

- `/orders`: order can be created without stock and shows production reservation/pending status.
- `/production`: production board shows order cards, linked reservations, and stock-replenishment production cards.
- `/inventory`: surplus stock appears only after production completion.
- `/customers/:id`: customer order history shows linked production stage and pending/ready/delivered quantities.
- Mobile viewport: production card totals and actions remain usable without horizontal overflow.

## Handoff Criteria

- All local checks pass.
- Migration is reviewed and applied safely.
- Production reservation, completion, surplus, delivery, cancellation, partial fulfillment, stock replenishment, and duplicate-completion flows are validated.
- ADMIN and Colaborador authorization behavior is verified.

## Validation Notes

- 2026-06-16: `npx supabase db push --linked --yes` applied the production migration to the linked Supabase project.
- 2026-06-16: `npm run check:deploy` passed after the production module implementation.
- 2026-06-16: Browser desktop route checks loaded `/production`, `/orders`, `/inventory`, and `/customers` without console errors.
- 2026-06-16: Mobile viewport check through the browser automation API was inconclusive because the DOM snapshot came back empty after viewport override; manual mobile browser verification is still recommended before client demo.

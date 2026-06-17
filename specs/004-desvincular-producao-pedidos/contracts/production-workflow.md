# Contract: Production Workflow

This contract describes the user-facing behavior expected for decoupled customer orders and production orders.

## Production Board Contract

### Board Columns

The production board MUST show production order cards grouped by production stage, not customer order status.

Each card MUST display:
- Product name.
- Planned quantity.
- Quantity reserved for customer orders.
- Expected surplus.
- Current stage/status.
- Count of linked customer orders or reservations.
- Warning when linked reservations exceed, match, or nearly consume production quantity.
- Clear indication when the order has no customer reservations and exists for stock replenishment.

### Card Actions

- Colaborador MAY move allowed operational stages.
- ADMIN MAY create, adjust, complete, and cancel production orders.
- Stock-affecting actions MUST require confirmation.
- Completed/cancelled orders MUST not allow duplicate completion.

## Customer Order Creation Contract

Customer orders MUST be allowed even when available stock is zero. In that case, affected order items MUST be marked as pending production/reservation demand instead of being blocked.

## Production Order Creation Contract

Required inputs:
- Product.
- Planned quantity.
- Optional notes.
- Optional linked customer order item reservations.

Validation:
- Planned quantity must be greater than zero.
- Product must be active.
- Linked order item product must match the production order product.
- Reservation total cannot exceed planned quantity.
- Reservation quantity for an order item cannot exceed remaining unreserved quantity for that item.
- A production order with no linked reservations is valid and, when completed, sends all confirmed produced quantity to available stock.

Expected output:
- A production order card appears on the production board.
- Linked customer order items show their production reservation.
- Expected surplus is visible before completion.

## Reservation Contract

Users MUST be able to:
- Link an order item to an eligible production order.
- See already-reserved quantity for the order item.
- Release a reservation before fulfillment when allowed.
- Identify which customer and order each reservation belongs to.

The system MUST block:
- Reserving a product into a production order for a different product.
- Reserving more than the production order planned capacity.
- Reserving more than the order item remaining quantity.
- Reserving into completed or cancelled production orders.

If a linked customer order item is cancelled:
- The reservation is released.
- If the production order continues, the released quantity becomes expected surplus.
- That quantity enters available stock only when produced and completed.

## Completion Contract

ADMIN completion flow MUST request:
- Actual produced quantity.
- Confirmation that stock/customer effects should be applied.
- Optional notes for differences from planned quantity.

On completion:
- Linked customer reservations become reserved/ready for delivery up to the produced quantity available for customer commitments.
- Confirmed surplus is added to available stock.
- Production orders without linked customer reservations add all confirmed produced quantity to available stock.
- Stock movement and production event history are recorded.
- Repeating completion does not duplicate stock movements.

When actual produced quantity is below reserved customer quantity:
- System allocates produced quantity automatically by customer order creation order.
- System marks any remaining customer quantity as pending production/reservation.
- System shows shortage quantity and affected customer orders.

## Customer Order Visibility Contract

From a customer order or customer detail screen, users MUST see:
- Whether each item is pending production/reservation, unreserved, reserved, ready for delivery, partially fulfilled, fulfilled, released, or cancelled.
- Linked production order identifier.
- Current production stage.
- Reserved quantity, ready-for-delivery quantity, fulfilled quantity, and remaining pending quantity.

Moving a production order stage MUST NOT automatically mark the customer order as delivered.

## Inventory Contract

Inventory MUST show:
- Available quantity.
- Reserved quantity for customer commitments.
- Surplus generated from completed production orders.
- Stock replenishment generated from production orders without linked customer reservations.
- Relevant stock movements for audit.

Inventory MUST NOT show planned surplus as available before completion.

## WhatsApp Contract

This feature does not change WhatsApp provider behavior, webhooks, message storage, outbound sending, or conversation linking. Future messaging may use production status as read-only context, but that is outside this feature.

# Data Model: Desvincular Pedidos da Producao

## Existing Entities Affected

### orders

Commercial customer commitment.

**Existing fields used**:
- `id`
- `customer_id`
- `status`
- `total`
- `notes`
- `created_by`
- timestamps

**Planned behavior changes**:
- No longer represents a production card.
- Can be created even when no stock is available for immediate delivery.
- Commercial status remains separate from production stage.
- Delivery/cancellation must coordinate with production reservations without duplicating stock effects.

### order_items

Commercial line item requested by the customer.

**Existing fields used**:
- `id`
- `order_id`
- `product_id`
- `quantity`
- `unit_price`

**Planned behavior changes**:
- Can be pending production/reservation when there is no immediate stock.
- Can be reserved into production reservations up to its requested quantity.
- Can be partially fulfilled if produced quantity is insufficient.
- Must expose reservation, ready-for-delivery, fulfilled, cancelled, and pending quantities in order/customer views.

### products

Inventory and catalog product.

**Existing fields used**:
- `id`
- `name`
- `price`
- `stock_qty`
- `reserved_qty`
- `active`

**Planned behavior changes**:
- `stock_qty` remains physical/available accounting base.
- `reserved_qty` must represent customer commitments, including produced units ready for delivery.
- Confirmed surplus from production increases available stock.
- Confirmed production without linked customer orders increases available stock for the full produced quantity.

## New Entities

### production_orders

Factory work unit for a planned production lot.

**Fields**:
- `id`: unique identifier
- `product_id`: product being produced
- `planned_qty`: planned quantity to produce
- `produced_qty`: actual quantity confirmed at completion, nullable until complete
- `reserved_qty`: derived or stored total active quantity reserved for linked customer order items
- `allocated_customer_qty`: derived or stored quantity produced and allocated to customer reservations
- `surplus_qty`: derived or stored produced quantity not allocated to customer reservations
- `stage`: production kanban stage
- `status`: lifecycle state (`draft`, `scheduled`, `in_progress`, `completed`, `cancelled`)
- `notes`: operational notes
- `created_by`: user who created the order
- `completed_by`: user who completed the order
- `completed_at`: completion timestamp
- `created_at`, `updated_at`

**Validation rules**:
- `planned_qty` must be greater than zero.
- `produced_qty` must be null before completion or non-negative at completion.
- `product_id` must reference an active product for new orders.
- Production orders may be created without linked reservations.
- Completed or cancelled orders cannot be completed again.
- Cancelled orders cannot accept new reservations.

**Relationships**:
- Belongs to one `products` row.
- Has many `production_reservations`.
- Has many `production_events`.
- May generate one or more `stock_movements`.

### production_reservations

Link between a customer order item and a production order.

**Fields**:
- `id`: unique identifier
- `production_order_id`: linked production order
- `order_item_id`: linked customer order item
- `quantity`: quantity reserved from the production order for the customer item
- `allocated_qty`: produced quantity allocated to this reservation
- `pending_qty`: remaining quantity not yet produced/allocated
- `status`: reservation state (`reserved`, `ready_for_delivery`, `partially_fulfilled`, `fulfilled`, `released`, `cancelled`)
- `created_by`: user who created the reservation
- `created_at`, `updated_at`

**Validation rules**:
- `quantity` must be greater than zero.
- Reservation product must match the production order product and order item product.
- Sum of active reservations for a production order cannot exceed its planned quantity unless the production order is adjusted first.
- Sum of active reservations for an order item cannot exceed the order item quantity.
- If production is insufficient, reservations are allocated by parent customer order creation time until produced quantity is exhausted.
- Cancelled order items release active reservations; released quantities become production surplus if the production order continues.

**Relationships**:
- Belongs to one `production_orders` row.
- Belongs to one `order_items` row.
- Indirectly links to `orders`, `customers`, and `products`.

### production_events

Audit history of production and reservation actions.

**Fields**:
- `id`: unique identifier
- `production_order_id`: related production order
- `reservation_id`: optional related reservation
- `event_type`: event kind (`created`, `reserved`, `stage_changed`, `completed`, `surplus_added`, `ready_for_delivery`, `partial_fulfillment`, `fulfilled`, `released`, `cancelled`, `adjusted`)
- `quantity`: optional quantity affected
- `from_value`: optional previous stage/status/quantity
- `to_value`: optional new stage/status/quantity
- `notes`: optional reason/details
- `created_by`: user who performed the action
- `created_at`

**Validation rules**:
- Event type is required.
- Events are append-only after creation.

### stock_movements

Auditable inventory movement caused by production completion, surplus, delivery, cancellation, or manual adjustment.

**Fields**:
- `id`: unique identifier
- `product_id`: affected product
- `production_order_id`: optional source production order
- `order_id`: optional customer order
- `order_item_id`: optional customer order item
- `movement_type`: `production_surplus_in`, `stock_replenishment_in`, `customer_fulfillment_out`, `reservation_release`, `partial_fulfillment`, `manual_adjustment`
- `quantity`: positive quantity moved
- `stock_delta`: signed effect on total stock
- `reserved_delta`: signed effect on reserved stock
- `notes`: reason/details
- `created_by`: user who performed the action
- `created_at`

**Validation rules**:
- Quantity must be greater than zero.
- Movement must have at least one business source (`production_order_id`, `order_id`, or manual adjustment note).
- Completion-generated movement must be idempotent per production order and movement type.
- Stock entry for an order without customer reservations uses `stock_replenishment_in` for the full produced quantity.

## State Transitions

### Production Order Lifecycle

```text
draft -> scheduled -> in_progress -> completed
draft -> cancelled
scheduled -> cancelled
in_progress -> cancelled
```

**Rules**:
- New reservations allowed in `draft`, `scheduled`, and `in_progress`.
- Completion allowed only by ADMIN.
- Cancellation with active reservations requires ADMIN and releases or preserves reservations according to the selected cancellation action.
- Completed orders are immutable for stock-affecting fields except by explicit ADMIN correction flow.

### Reservation Lifecycle

```text
reserved -> ready_for_delivery
reserved -> partially_fulfilled
partially_fulfilled -> ready_for_delivery
ready_for_delivery -> fulfilled
reserved -> released
ready_for_delivery -> released
reserved -> cancelled
```

**Rules**:
- `ready_for_delivery` means produced quantity is reserved for the customer but not delivered.
- `partially_fulfilled` records produced quantity allocated to the customer and leaves remaining quantity pending.
- `fulfilled` consumes the customer commitment on delivery.
- `released` removes the link to production and frees capacity or converts to surplus.
- `cancelled` records cancellation due to order or production cancellation.

## Derived Values

- `production_order.reserved_qty`: sum of active reservation quantities.
- `production_order.expected_surplus_qty`: `planned_qty - reserved_qty`.
- `production_order.actual_surplus_qty`: `produced_qty - total_allocated_to_customer_reservations`.
- `product.available_qty`: `stock_qty - reserved_qty`.
- `order_item.pending_production_qty`: requested quantity minus ready-for-delivery or fulfilled quantity.

## Authorization

- ADMIN: create, adjust, complete, cancel production orders; create/release reservations; confirm stock movements; perform corrections.
- Colaborador: view production board, view reservations, move allowed operational stages, and request/prepare reservations if UI supports approval.
- Anonymous users: no access.

## Migration Notes

- Add new tables with RLS enabled before exposing to authenticated users.
- Grant only authenticated access where required and restrict write policies by role using existing profile role model.
- Review existing triggers that reserve stock on `order_items` creation; this feature must allow order creation without available stock and avoid double-counting production reservations.

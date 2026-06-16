# Data Model: Modulo de Clientes CRM

## Customer

Represents an Arenitos Moller client used for CRM, WhatsApp contact, orders and
commercial context.

### Fields

- `id`: unique identifier.
- `name`: required client name.
- `phone`: optional WhatsApp/contact phone.
- `email`: optional email.
- `notes`: optional operational notes.
- `address_street`: optional street, road or locality.
- `address_number`: optional address number.
- `address_complement`: optional complement/reference.
- `address_neighborhood`: optional neighborhood.
- `address_city`: optional city.
- `address_state`: optional UF/state.
- `address_postal_code`: optional CEP/postal code.
- `freight_estimate`: optional positive estimated freight amount.
- `freight_notes`: optional explanation or commercial context for the estimate.
- `freight_updated_at`: optional timestamp of latest freight estimate update.
- `created_at`: creation timestamp.
- `updated_at`: latest update timestamp.

### Validation Rules

- `name` is required and cannot be blank.
- `freight_estimate` must be null or greater than zero.
- `freight_estimate` should require enough address context or freight notes to
  explain the estimate.
- Missing phone, email, address or freight must be displayed as clear empty
  states, not as errors.

## Customer Address

Address data stored on Customer for the current operational address.

### Fields

- Street/locality, number, complement, neighborhood, city, state and postal code.

### Validation Rules

- Address can be incomplete during initial customer creation.
- Incomplete address should reduce freight estimate confidence and prompt the
  user to complete it before relying on the value.

## Freight Estimate

Commercial support information associated with a customer.

### Fields

- Estimated amount.
- Notes/reference.
- Latest update timestamp.

### Validation Rules

- Amount must be positive when provided.
- Notes are recommended when address is incomplete or estimate is approximate.
- Updating amount or notes refreshes the latest update timestamp.

## Order

Existing customer order used for purchase history.

### Relationships

- Belongs to one Customer.
- Has many Order Items.

### Usage in This Feature

- Read status, total, created date and items for customer history.
- No status transition, stock reservation, release or deduction is changed.

## Order Item

Existing line item used to show purchased products and unit values.

### Relationships

- Belongs to one Order.
- References one Product.

## State Transitions

- Customer can be created, updated and viewed.
- Freight estimate can move from empty to set, set to updated, or set to empty
  only if the UI explicitly supports clearing it.
- Orders remain controlled by existing order workflows; this feature only reads
  them.

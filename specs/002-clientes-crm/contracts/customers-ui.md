# UI Contract: Customers CRM

## Route: `/customers`

### Purpose

List, search and create customers.

### Required States

- Loading state while customers are fetched.
- Empty state when no customers exist.
- Empty search state when no customer matches the query.
- Error state when customers cannot be loaded.

### Required Interactions

- Search by name, phone, email, city, neighborhood or address.
- Open create customer dialog.
- Navigate to customer detail by selecting a customer row/card.

### List Item Content

Each customer result must show:

- Name.
- At least one contact identifier when available.
- Address summary when available.
- Clear missing-contact label when phone/email is absent.

## Dialog: Customer Create/Edit

### Required Fields

- Name (required).
- Phone/WhatsApp.
- Email.
- Address fields: street/locality, number, complement, neighborhood, city, UF,
  CEP.
- Freight estimate.
- Freight notes.
- General notes.

### Validation

- Missing name blocks save with a clear message.
- Invalid freight value blocks save with a clear message.
- Incomplete address does not block customer save, but freight estimate should
  show guidance if the estimate lacks address context and notes.

### Responsive Behavior

- Dialog content must fit mobile viewport with vertical scrolling.
- Inputs must be touch-friendly and avoid horizontal overflow.

## Route: `/customers/$id`

### Purpose

Show customer profile, address, commercial summary, freight estimate and order
history.

### Required Sections

- Header with name, phone, email and quick actions.
- Address card.
- Freight estimate card.
- Summary of purchases.
- Order history with status, date, total and items.
- Notes section or visible notes content.

### Required Interactions

- Edit customer.
- Open chat when phone exists.
- Start new order from customer context.

### Order History Content

Each order entry must show:

- Order identifier.
- Created date.
- Status label.
- Total amount.
- Items with quantity, product name and unit price.

## Permissions

- Authenticated ADMIN and Colaborador users can create, edit and view customer
  records.
- Unauthenticated users must not access customer routes.
- Deleting or merging customers is out of scope for this feature.

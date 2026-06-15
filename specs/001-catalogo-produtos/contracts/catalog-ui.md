# UI Contract: Catalogo de Produtos

## Route

- Path: `/catalog`
- Navigation label: `Catalogo`
- Authentication: required
- Roles:
  - ADMIN: view list, create product, edit product, inactivate product, create
    unit measure.
  - Colaborador: view list and product details only.

## Catalog List

Required visible data for each active product:
- Product image.
- Product name.
- Unit of measure.
- Price per unit.
- Active/inactive status when viewing administrative context.

Expected states:
- Loading state while products are fetched.
- Empty state when no products exist.
- Validation/error state when product query fails.
- Mobile layout with single-column cards and touch-friendly actions.
- Desktop layout may use denser grid or table-like cards.

## Create Product

ADMIN-only command.

Inputs:
- Image upload: required.
- Product name: required.
- Unit measure: required, selected from controlled list.
- Price per unit: required, positive monetary value.

Actions:
- Save creates an active product.
- Cancel closes without saving.
- Add unit measure is available to ADMIN when needed.

Validation:
- Missing required fields are shown before save.
- Invalid price blocks save.
- Invalid image type or oversized image blocks save with user guidance.

## Edit Product

ADMIN-only command.

Editable fields:
- Image.
- Name.
- Unit measure.
- Price per unit.
- Active status through explicit inactivation/reactivation control.

Rules:
- Saving updates the same product, never creates a duplicate.
- Inactivation preserves the product and hides it from future active selections.

## Colaborador Behavior

Colaborador can:
- Open catalog.
- View product image, name, unit, and price.

Colaborador cannot:
- See create/edit/inactivate controls as available actions.
- Submit mutations if attempting direct access.

## Mobile Acceptance Contract

At mobile widths:
- No horizontal scrolling for normal catalog use.
- Product image, name, unit, and price remain readable.
- Primary actions are reachable by touch.
- Dialogs or sheets fit the viewport and do not hide required submit/cancel
  controls.

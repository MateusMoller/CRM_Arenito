# Data Model: Catalogo de Produtos

## User/Profile

Represents an authenticated employee and their authorization role.

Fields:
- `id` UUID, primary key, references `auth.users(id)`.
- `role` text or enum, required, allowed values `ADMIN`, `Colaborador`.
- `created_at` timestamptz, required.
- `updated_at` timestamptz, required.

Relationships:
- One profile belongs to one authenticated user.

Validation:
- Role must be one of `ADMIN` or `Colaborador`.
- Authorization policies must not depend on user-editable metadata.

## UnitMeasure

Controlled unit list used by product price per unit.

Fields:
- `id` UUID, primary key.
- `name` text, required, human label such as `Metro quadrado`.
- `code` text, required, short code such as `m2`, `m3`, `un`.
- `active` boolean, required, default `true`.
- `created_by` UUID, nullable, references `auth.users(id)`.
- `created_at` timestamptz, required.
- `updated_at` timestamptz, required.

Relationships:
- One unit measure can be used by many products.

Validation:
- `name` must be non-empty.
- `code` must be unique case-insensitively.
- Only ADMIN can create or update unit measures.
- Colaborador can read active units for catalog viewing.

Initial seed candidates:
- `un` - Unidade
- `m` - Metro
- `m2` - Metro quadrado
- `m3` - Metro cubico
- `pc` - Peca

## Product

Catalog item used now for product master data and later by orders, stock, and
production.

Existing fields preserved:
- `id` UUID, primary key.
- `name` text, required.
- `sku` text, nullable, existing compatibility field.
- `price` numeric(12,2), required.
- `stock_qty` integer, required, existing stock field.
- `reserved_qty` integer, required, existing reservation field.
- `created_at` timestamptz, required.
- `updated_at` timestamptz, required.

New/changed catalog fields:
- `unit_measure_id` UUID, required, references `unit_measures(id)`.
- `image_path` text, required for active products.
- `active` boolean, required, default `true`.

Relationships:
- Many products use one unit measure.
- Existing `order_items.product_id` continues to reference `products.id`.

Validation:
- Active product must have `name`, `unit_measure_id`, `image_path`, and
  `price > 0`.
- `stock_qty >= 0` and `reserved_qty >= 0` constraints remain unchanged.
- Colaborador can read products.
- ADMIN can create, edit, and inactivate products.
- Normal catalog flow does not permanently delete products.

State transitions:
- `active -> inactive`: ADMIN inactivates product; product remains stored and
  available for historical references, but should not appear as available for
  future new links.
- `inactive -> active`: allowed for ADMIN only if required fields are valid.

## ProductImage

Storage object referenced by Product.

Fields:
- `bucket` fixed to product image bucket.
- `path` stored in `products.image_path`.
- `content_type` image-only.
- `size` limited to the chosen product image maximum.

Validation:
- Upload is direct from the catalog UI.
- Product cannot be active without an image path.
- ADMIN can upload/replace images.
- Authenticated users can read images needed to view catalog products.

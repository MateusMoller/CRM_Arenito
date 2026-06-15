# Quickstart: Catalogo de Produtos

## Prerequisites

- Branch `001-catalogo-produtos` checked out.
- Supabase project configured with current environment variables.
- Dependencies installed.
- Node.js 24.16.0 LTS, matching `.nvmrc`, `.node-version`, and the
  `package.json` engines field.
- Latest catalog migration applied to Supabase.
- At least one authenticated user promoted to `ADMIN` in `public.profiles`.

## Build and Static Checks

```powershell
bun run lint
bun run build
```

## Manual Verification

1. Start the app.

   ```powershell
   bun run dev
   ```

2. Sign in as an ADMIN user.

3. Open `/catalog`.

4. Create a product with:
   - Uploaded image.
   - Product name.
   - Existing unit of measure.
   - Positive price per unit.

5. Confirm the product appears in the catalog with image, name, unit, and price.

6. Add a new unit of measure as ADMIN and create another product using it.

7. Edit an existing product and confirm the same product updates without
   duplication.

8. Inactivate a product and confirm it no longer appears as available for new
   active use, while remaining preserved for history/admin viewing.

9. Sign in as a Colaborador.

10. Confirm Colaborador can view catalog products but cannot create, edit,
    inactivate products, or create units of measure.

11. Test mobile responsiveness at a narrow viewport:
    - No horizontal scroll.
    - No overlapping text or controls.
    - Product cards remain readable.
    - Form controls are usable by touch.

## Data Checks

- Active products have `name`, `unit_measure_id`, `image_path`, and `price > 0`.
- Product image paths point to objects in the product image bucket.
- Unit measure codes are unique.
- RLS prevents Colaborador mutation attempts.
- Existing stock fields remain unchanged by catalog create/edit operations.

## Admin Bootstrap

New users receive the `Colaborador` role by default. Promote the first
administrator directly in Supabase before validating ADMIN flows:

```sql
UPDATE public.profiles
SET role = 'ADMIN'
WHERE id = '<auth-user-id>';
```

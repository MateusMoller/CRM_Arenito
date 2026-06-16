# Quickstart: Modulo de Clientes CRM

## Prerequisites

- Branch `002-clientes-crm` checked out.
- Supabase project configured with current environment variables.
- Latest customer CRM migrations applied to Supabase.
- Dependencies installed.
- Node.js 24.16.0 LTS, matching project runtime files.
- At least one authenticated user available.

## Build and Static Checks

```powershell
node ./node_modules/typescript/bin/tsc --noEmit
npx eslint src/components/CustomerDialog.tsx src/lib/customer.ts src/routes/_authenticated/customers.tsx 'src/routes/_authenticated/customers_.$id.tsx' src/integrations/supabase/types.ts
npm run build
npx supabase db lint --linked
```

## Manual Verification

1. Start the app.

   ```powershell
   npm run dev
   ```

2. Sign in as an authenticated user.

3. Open `/customers`.

4. Create a customer with:
   - Name.
   - WhatsApp phone.
   - Email.
   - Address.
   - Freight estimate.
   - Freight notes.
   - General notes.

5. Confirm the customer appears in the list with contact and address summary.

6. Try to create or edit another customer using the same WhatsApp phone and
   confirm the app blocks the duplicate and points to the existing cadastro.

7. Search for the customer by name, phone, city and neighborhood.

8. Open the customer detail page.

9. Confirm the profile shows:
   - Contact data.
   - Address.
   - Current freight estimate, latest context and update timestamp.
   - Purchase summary.
   - Order history or empty history state.

10. Edit the customer and change address/freight estimate.

11. Confirm updates persist after page refresh.

12. If the customer has a phone, use the chat action and confirm it opens the
    chat context without changing message/webhook behavior.

13. Create a new order from the customer profile and confirm it appears in
    customer history without bypassing existing order/stock rules.

## Mobile Verification

- Repeat customer create/edit and detail view at a narrow viewport.
- Confirm inputs, buttons, address, freight and history content do not overlap
  and do not require manual zoom.

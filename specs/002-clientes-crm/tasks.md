# Tasks: Modulo de Clientes CRM

**Input**: Design documents from `/specs/002-clientes-crm/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/customers-ui.md, quickstart.md

**Tests**: Include focused verification tasks for authentication, authorization, WhatsApp linkage, order history read-only behavior, and Supabase schema validation. Automated tests are not required by the spec, so validation tasks use static checks, Supabase lint, and manual/browser verification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm project and feature context before implementation.

- [x] T001 Verify active feature context points to `specs/002-clientes-crm` in `.specify/feature.json`
- [x] T002 Verify `AGENTS.md` references `specs/002-clientes-crm/plan.md` between Spec Kit markers
- [x] T003 [P] Review current customer UI contract in `specs/002-clientes-crm/contracts/customers-ui.md`
- [x] T004 [P] Review existing customer routes in `src/routes/_authenticated/customers.tsx` and `src/routes/_authenticated/customers_.$id.tsx`
- [x] T005 [P] Review existing Supabase customer schema in `supabase/migrations/20260609162004_c76260c0-f999-4271-9f7a-00ec0cf4e469.sql` and `supabase/migrations/20260614150512_customer_address_fields.sql`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared schema, type, and authorization prerequisites required before all user stories can be complete.

**CRITICAL**: No user story should be considered complete until this phase is complete.

- [x] T006 Create Supabase migration for customer freight fields and confirm phone uniqueness validation in `supabase/migrations/`
- [x] T007 Update generated Supabase customer types with freight fields in `src/integrations/supabase/types.ts`
- [x] T008 [P] Add customer freight formatting and validation helpers in `src/lib/customer.ts`
- [x] T009 [P] Confirm `/customers` and `/customers/$id` remain under authenticated layout in `src/routes/_authenticated/route.tsx`
- [x] T010 Verify ADMIN and Colaborador can select, insert, and update customer rows while phone uniqueness remains enforced through existing RLS/schema in `supabase/migrations/20260609162004_c76260c0-f999-4271-9f7a-00ec0cf4e469.sql`
- [x] T011 Run Supabase schema lint for affected customer migrations using `npx supabase db lint --linked`

**Checkpoint**: Foundation ready - customer stories can now be implemented and verified.

---

## Phase 3: User Story 1 - Cadastrar e manter dados do cliente (Priority: P1) MVP

**Goal**: Authenticated users can create and edit customers with required name, contact, structured address, and notes.

**Independent Test**: Create a customer with name, phone, email, address, and notes, then edit address/contact data and confirm the detail page and list show updated data without duplicate customer records.

### Implementation for User Story 1

- [x] T012 [P] [US1] Ensure `CustomerFormValues` includes all customer contact and address fields in `src/lib/customer.ts`
- [x] T013 [P] [US1] Ensure address summary formatting covers missing and partial address values in `src/lib/customer.ts`
- [x] T014 [US1] Add or verify name-required validation in `src/components/CustomerDialog.tsx`
- [x] T015 [US1] Add or verify contact fields and duplicate phone/WhatsApp error handling in customer create/edit dialog in `src/components/CustomerDialog.tsx`
- [x] T016 [US1] Add or verify structured address fields in customer create/edit dialog in `src/components/CustomerDialog.tsx`
- [x] T017 [US1] Ensure customer create flow saves contact, address, and notes and blocks phone/WhatsApp already linked to another customer in `src/routes/_authenticated/customers.tsx`
- [x] T018 [US1] Ensure customer edit flow updates contact, address, and notes without duplicating records or reusing another customer's phone/WhatsApp in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T019 [US1] Show missing phone/contact state clearly in customer list and detail views in `src/routes/_authenticated/customers.tsx` and `src/routes/_authenticated/customers_.$id.tsx`
- [x] T020 [US1] Verify User Story 1 manually, including duplicate phone/WhatsApp blocking, using `specs/002-clientes-crm/quickstart.md`

**Checkpoint**: User Story 1 is fully functional and independently testable.

---

## Phase 4: User Story 2 - Consultar historico e contexto comercial do cliente (Priority: P2)

**Goal**: Authenticated users can open a customer profile and inspect order history, order items, statuses, and purchase summary.

**Independent Test**: With one customer that has orders and one customer without orders, verify the detail page shows correct history for the first and a clear empty state for the second.

### Implementation for User Story 2

- [x] T021 [P] [US2] Confirm order history query includes orders, order items, and product names in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T022 [P] [US2] Add or verify currency formatting for order totals and item unit prices in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T023 [US2] Add or verify customer purchase summary with order count and total purchased in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T024 [US2] Add or verify empty order history state in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T025 [US2] Ensure customer order history is read-only and does not mutate order status, reservations, delivery, cancellation, or stock in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T026 [US2] Verify User Story 2 manually using `specs/002-clientes-crm/quickstart.md`

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 - Registrar e consultar estimativa de frete (Priority: P3)

**Goal**: Authenticated users can edit and view the current customer freight estimate field with notes and address context.

**Independent Test**: Add a positive freight estimate to a customer with address, view it on the profile as the current value, edit it, and confirm invalid values are blocked with clear guidance.

### Implementation for User Story 3

- [x] T027 [US3] Add current-value `freight_estimate`, `freight_notes`, and `freight_updated_at` columns with positive-value constraint in `supabase/migrations/`
- [x] T028 [US3] Update customer type definitions for freight fields in `src/integrations/supabase/types.ts`
- [x] T029 [P] [US3] Add freight display formatter and validation helper in `src/lib/customer.ts`
- [x] T030 [US3] Add editable freight estimate and freight notes inputs to create/edit dialog in `src/components/CustomerDialog.tsx`
- [x] T031 [US3] Show guidance when freight estimate is entered without enough address context or notes in `src/components/CustomerDialog.tsx`
- [x] T032 [US3] Persist current freight estimate, notes, and latest update timestamp on customer create/update without keeping freight history in `src/routes/_authenticated/customers.tsx` and `src/routes/_authenticated/customers_.$id.tsx`
- [x] T033 [US3] Add current freight estimate card to customer detail page in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T034 [US3] Add clear empty freight state to customer detail page in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T035 [US3] Verify invalid freight values are blocked in UI and database using `specs/002-clientes-crm/quickstart.md`

**Checkpoint**: User Stories 1, 2, and 3 are independently functional.

---

## Phase 6: User Story 4 - Buscar clientes por dados operacionais (Priority: P4)

**Goal**: Authenticated users can quickly find customers by operational data and avoid duplicate records.

**Independent Test**: Search by name, phone, city, neighborhood, and address, and confirm matching customers appear with enough identifiers to distinguish similar records.

### Implementation for User Story 4

- [x] T036 [P] [US4] Ensure customer search covers name, phone, email, street, neighborhood, and city in `src/routes/_authenticated/customers.tsx`
- [x] T037 [US4] Add or verify list item identifiers include name, contact, and address summary in `src/routes/_authenticated/customers.tsx`
- [x] T038 [US4] Add or verify empty search state when no records match in `src/routes/_authenticated/customers.tsx`
- [x] T039 [US4] Verify search by name, phone, city, and neighborhood using `specs/002-clientes-crm/quickstart.md`

**Checkpoint**: All user stories should now be independently functional.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final verification, responsiveness, and documentation alignment.

- [x] T040 [P] Run TypeScript check with `node ./node_modules/typescript/bin/tsc --noEmit`
- [x] T041 [P] Run targeted ESLint for customer files with `npx eslint src/components/CustomerDialog.tsx src/lib/customer.ts src/routes/_authenticated/customers.tsx 'src/routes/_authenticated/customers_.$id.tsx' src/integrations/supabase/types.ts`
- [x] T042 Run production build with `npm run build`
- [x] T043 Verify Supabase migrations are aligned locally and remotely with `npx supabase migration list --linked`
- [x] T044 Verify no WhatsApp message/webhook behavior changed while opening chat from customer profile in `src/routes/_authenticated/customers_.$id.tsx`
- [x] T045 Verify order history did not change production kanban or stock behavior using `specs/002-clientes-crm/quickstart.md`
- [x] T046 Verify mobile layout for `/customers` and `/customers/$id` using `specs/002-clientes-crm/quickstart.md`
- [x] T047 Update `specs/002-clientes-crm/quickstart.md` if verification commands or manual steps changed during implementation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - blocks full completion of all user stories
- **User Stories (Phase 3+)**: Depend on Foundational phase completion
- **Polish (Phase 7)**: Depends on desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - MVP for customer create/edit
- **User Story 2 (P2)**: Can start after Foundational, but is most useful after US1 customer detail exists
- **User Story 3 (P3)**: Can start after Foundational, integrates with US1 dialog and US2 detail page
- **User Story 4 (P4)**: Can start after Foundational and can be completed independently of freight

### Within Each User Story

- Schema and type updates before UI persistence
- Helpers before UI formatting and validation
- Dialog inputs before route persistence
- Core implementation before quickstart verification

### Parallel Opportunities

- T003, T004, and T005 can run in parallel during setup
- T008 and T009 can run in parallel during foundation
- T012 and T013 can run in parallel for US1
- T021 and T022 can run in parallel for US2
- T029 can run in parallel with migration/type preparation after T027 is drafted
- T036 can run in parallel with later freight work because search is route-local
- T040 and T041 can run in parallel during polish

---

## Parallel Example: User Story 1

```bash
# Parallel helper and type/UI review tasks:
Task: "Ensure CustomerFormValues includes all customer contact and address fields in src/lib/customer.ts"
Task: "Ensure address summary formatting covers missing and partial address values in src/lib/customer.ts"
```

## Parallel Example: User Story 2

```bash
# Parallel detail-page verification tasks:
Task: "Confirm order history query includes orders, order items, and product names in src/routes/_authenticated/customers_.$id.tsx"
Task: "Add or verify currency formatting for order totals and item unit prices in src/routes/_authenticated/customers_.$id.tsx"
```

## Parallel Example: User Story 3

```bash
# Parallel freight preparation tasks after schema decision:
Task: "Update customer type definitions for current freight fields in src/integrations/supabase/types.ts"
Task: "Add current freight display formatter and validation helper in src/lib/customer.ts"
```

## Parallel Example: User Story 4

```bash
# Search and presentation tasks:
Task: "Ensure customer search covers name, phone, email, street, neighborhood, and city in src/routes/_authenticated/customers.tsx"
Task: "Add or verify list item identifiers include name, contact, and address summary in src/routes/_authenticated/customers.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. Stop and validate customer creation/editing independently

### Incremental Delivery

1. Setup + Foundational -> customer schema and route baseline ready
2. US1 -> create/edit customer profile with address
3. US2 -> order history and summary
4. US3 -> freight estimate
5. US4 -> operational search and duplicate-risk reduction
6. Polish -> static checks, Supabase lint, browser/mobile verification

### Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [US1], [US2], [US3], and [US4] map to prioritized user stories in `spec.md`
- Each user story includes its own independent verification task
- This feature reads WhatsApp/order/stock context but must not mutate WhatsApp messages, production kanban, or inventory accounting

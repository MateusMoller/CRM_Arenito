# Tasks: Desvincular Pedidos da Producao

**Input**: Design documents from `/specs/004-desvincular-producao-pedidos/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/production-workflow.md, quickstart.md

**Tests**: No automated TDD suite was requested. Because this feature touches authorization, order status transitions, production sequencing, and inventory accounting, tasks include focused verification for migration/RLS, ADMIN/Colaborador behavior, reservation limits, stock movements, duplicate completion, and browser smoke checks.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm current project state, affected files, and migration path before changing production/order/stock behavior.

- [X] T001 Verify active feature context points to `specs/004-desvincular-producao-pedidos` in `.specify/feature.json`
- [X] T002 Verify `AGENTS.md` references `specs/004-desvincular-producao-pedidos/plan.md` between Spec Kit markers
- [X] T003 [P] Review current order kanban implementation in `src/routes/_authenticated/orders.tsx`
- [X] T004 [P] Review current order creation behavior in `src/components/NewOrderDialog.tsx`
- [X] T005 [P] Review current inventory behavior in `src/routes/_authenticated/inventory.tsx`
- [X] T006 [P] Review current customer order history behavior in `src/routes/_authenticated/customers_.$id.tsx`
- [X] T007 [P] Review current stock/order triggers in `supabase/migrations/20260609162004_c76260c0-f999-4271-9f7a-00ec0cf4e469.sql`
- [X] T008 [P] Review current generated Supabase types in `src/integrations/supabase/types.ts`
- [X] T009 Document current pre-change stock reservation behavior and implementation risk in `specs/004-desvincular-producao-pedidos/implementation-notes.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, shared production domain helpers, and navigation needed before any user story can work.

**CRITICAL**: No user story work should begin until this phase is complete.

- [X] T010 Create a Supabase migration for production decoupling using `npx supabase migration new production_orders` and edit the generated file under `supabase/migrations/`
- [X] T011 Define production lifecycle enums, production orders, production reservations, production events, and stock movements in the generated `supabase/migrations/*_production_orders.sql`
- [X] T012 Add constraints and indexes for product matching, positive quantities, non-duplicate completion movements, active reservation sums, and lookup performance in the generated `supabase/migrations/*_production_orders.sql`
- [X] T013 Add RLS policies for `production_orders`, `production_reservations`, `production_events`, and `stock_movements` in the generated `supabase/migrations/*_production_orders.sql`
- [X] T014 Add role-aware database functions or policies for ADMIN-only stock-affecting actions in the generated `supabase/migrations/*_production_orders.sql`
- [X] T015 Adjust or replace existing order item/order status stock triggers to prevent double reservation and double deduction in the generated `supabase/migrations/*_production_orders.sql`
- [X] T016 Generate or update Supabase TypeScript types after schema changes in `src/integrations/supabase/types.ts`
- [X] T017 [P] Create production status constants, labels, and transition helpers in `src/lib/production-status.ts`
- [X] T018 [P] Create production quantity calculation helpers and formatters in `src/lib/production.ts`
- [X] T019 [P] Add reusable role/action guards for production permissions in `src/lib/roles.ts`
- [X] T020 Add production navigation item and icon to `src/routes/_authenticated/route.tsx`
- [X] T021 Create base production route shell with authenticated access in `src/routes/_authenticated/production.tsx`
- [X] T022 Verify migration applies locally or to the linked Supabase project and update `specs/004-desvincular-producao-pedidos/implementation-notes.md`
- [X] T023 Verify new RLS policies block anonymous access and enforce ADMIN/Colaborador expectations, then record evidence in `specs/004-desvincular-producao-pedidos/implementation-notes.md`

**Checkpoint**: Foundation ready - production orders can be built on top of schema, helpers, navigation, and authorization.

---

## Phase 3: User Story 1 - Planejar producao maior que o pedido (Priority: P1) MVP

**Goal**: Create a production order with a planned quantity larger than a customer order item and reserve that customer quantity inside the production order.

**Independent Test**: Create a 50-unit customer order item, create a 100-unit production order for the same product, reserve 50 units from the order item, and confirm the production card shows planned 100, reserved 50, expected surplus 50.

### Implementation for User Story 1

- [X] T024 [US1] Implement production order creation and reservation data operations in `src/lib/production.ts`
- [X] T025 [P] [US1] Create production order form component in `src/components/ProductionOrderDialog.tsx`
- [X] T026 [P] [US1] Create production reservation picker component for eligible order items in `src/components/ProductionReservationPicker.tsx`
- [X] T027 [US1] Render production board cards with planned, reserved, and expected surplus quantities in `src/routes/_authenticated/production.tsx`
- [X] T028 [US1] Integrate `ProductionOrderDialog` into `src/routes/_authenticated/production.tsx`
- [X] T029 [US1] Block reservations where the order item product differs from the production order product in `src/lib/production.ts`
- [X] T030 [US1] Block reservations exceeding production planned quantity or remaining order item quantity in `src/lib/production.ts`
- [X] T031 [US1] Show user-facing validation errors for invalid production order or reservation input in `src/components/ProductionOrderDialog.tsx`
- [X] T032 [US1] Show production reservation status on order cards or item summaries in `src/routes/_authenticated/orders.tsx`
- [ ] T033 [US1] Verify the 50-unit order into 100-unit production order scenario from `specs/004-desvincular-producao-pedidos/quickstart.md`
- [ ] T034 [US1] Verify over-reservation and mismatched-product reservation are blocked and record result in `specs/004-desvincular-producao-pedidos/implementation-notes.md`

**Checkpoint**: User Story 1 is functional as MVP: customer quantity can be reserved inside a larger production order.

---

## Phase 4: User Story 2 - Acompanhar producao separada do pedido (Priority: P2)

**Goal**: Move production orders through production stages while keeping customer order commercial status separate and visible.

**Independent Test**: Move a production order with linked customer reservations through the production board and confirm linked orders remain associated but are not marked delivered by production movement.

### Implementation for User Story 2

- [X] T035 [US2] Implement production stage update operation with allowed transitions in `src/lib/production.ts`
- [X] T036 [US2] Add stage movement controls to production cards in `src/routes/_authenticated/production.tsx`
- [X] T037 [US2] Create production order detail component showing linked customer orders, reservations, and stage history in `src/components/ProductionOrderDetails.tsx`
- [X] T038 [US2] Integrate `ProductionOrderDetails` into `src/routes/_authenticated/production.tsx`
- [X] T039 [US2] Record stage change events in `production_events` through `src/lib/production.ts`
- [X] T040 [US2] Display linked production order and current production stage for each customer order item in `src/routes/_authenticated/customers_.$id.tsx`
- [X] T041 [US2] Ensure production stage movement does not update commercial order status in `src/routes/_authenticated/production.tsx`
- [X] T042 [US2] Verify Colaborador can view reservations and move allowed production stages but cannot perform stock-affecting actions in `src/routes/_authenticated/production.tsx`
- [ ] T043 [US2] Verify order status remains unchanged after production stage movement and record result in `specs/004-desvincular-producao-pedidos/implementation-notes.md`

**Checkpoint**: User Story 2 works independently: production kanban controls production orders, not customer order delivery.

---

## Phase 5: User Story 3 - Concluir lote e atualizar estoque excedente (Priority: P3)

**Goal**: Complete a production order, fulfill linked customer reservations, and add only confirmed surplus to available stock exactly once.

**Independent Test**: Complete a 100-unit production order with 50 units reserved for a customer, fulfill/deliver the 50-unit commitment, and confirm exactly 50 surplus units are added to stock with no duplicate entry on repeated completion attempts.

### Implementation for User Story 3

- [X] T044 [US3] Implement ADMIN-only production completion operation with actual produced quantity in `src/lib/production.ts`
- [X] T045 [US3] Implement surplus stock movement creation and idempotency checks in `src/lib/production.ts`
- [X] T046 [US3] Implement reservation fulfillment and shortage validation in `src/lib/production.ts`
- [X] T047 [US3] Create production completion confirmation UI in `src/components/ProductionCompletionDialog.tsx`
- [X] T048 [US3] Integrate `ProductionCompletionDialog` into `src/routes/_authenticated/production.tsx`
- [X] T049 [US3] Implement automatic partial allocation by customer order creation order when produced quantity is lower than total reserved quantity in `src/lib/production.ts`
- [X] T050 [US3] Implement customer order cancellation reservation release so released quantity becomes surplus if production continues in `src/lib/production.ts`
- [X] T051 [US3] Update order delivery behavior to coordinate with ready-for-delivery production reservations in `src/routes/_authenticated/orders.tsx`
- [X] T052 [US3] Display production-generated stock movements and surplus context in `src/routes/_authenticated/inventory.tsx`
- [ ] T053 [US3] Record completion, fulfillment, surplus, shortage, and reservation release events in `production_events` through `src/lib/production.ts`
- [ ] T054 [US3] Verify completing the same production order twice does not duplicate stock in `src/lib/production.ts`
- [ ] T055 [US3] Verify the 100 produced, 50 delivered, 50 stock surplus scenario from `specs/004-desvincular-producao-pedidos/quickstart.md`
- [ ] T056 [US3] Verify produced quantity lower than reserved quantity allocates by customer order creation order and leaves remaining quantities pending in `src/components/ProductionCompletionDialog.tsx`
- [ ] T057 [US3] Verify production order without customer reservations adds the full produced quantity to available stock in `src/routes/_authenticated/production.tsx`

**Checkpoint**: User Story 3 completes the business cycle: production fulfillment and surplus stock are consistent and auditable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, responsiveness, documentation, and deployment readiness.

- [X] T058 [P] Update dashboard production/order/stock indicators to reflect production reservations and surplus in `src/routes/_authenticated/dashboard.tsx`
- [X] T059 [P] Update production-related labels and Portuguese UX copy in `src/lib/production-status.ts`
- [X] T060 [P] Update generated route tree if required in `src/routeTree.gen.ts`
- [X] T061 Validate `/production`, `/orders`, `/inventory`, and `/customers/:id` in desktop browser according to `specs/004-desvincular-producao-pedidos/quickstart.md`
- [ ] T062 Validate `/production`, `/orders`, `/inventory`, and `/customers/:id` in mobile viewport according to `specs/004-desvincular-producao-pedidos/quickstart.md`
- [X] T063 Verify WhatsApp screens and webhook behavior remain unchanged in `src/routes/_authenticated/chat.tsx` and `src/routes/api/public/webhooks/whatsapp.ts`
- [X] T064 Run Supabase migration list/check against linked project and record result in `specs/004-desvincular-producao-pedidos/implementation-notes.md`
- [X] T065 Run TypeScript check with `npm run typecheck`
- [X] T066 Run lint with `npm run lint`
- [X] T067 Run production build with `npm run build`
- [X] T068 Run deploy readiness check with `npm run check:deploy`
- [X] T069 Verify `git status --short` does not include `.env`, `.vercel/project.json`, generated secrets, or accidental build outputs
- [X] T070 Update `specs/004-desvincular-producao-pedidos/quickstart.md` with any final validation notes discovered during implementation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - blocks all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational; delivers MVP reservation of a customer order item inside a larger production order
- **User Story 2 (Phase 4)**: Depends on Foundational and benefits from US1 reservations; production stage movement can be validated once production orders exist
- **User Story 3 (Phase 5)**: Depends on US1 and US2 because completion requires production orders, reservations, and stage context
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Required MVP; enables production orders and reservations
- **User Story 2 (P2)**: Requires production orders from US1 but keeps commercial order status independent
- **User Story 3 (P3)**: Requires production orders/reservations from US1 and production stage model from US2

### Within Each User Story

- Schema and types before domain helpers
- Domain helpers before UI integration
- Core validation before browser verification
- Authorization checks before handoff
- Stock-affecting operations must be verified for duplicate prevention before deployment

### Parallel Opportunities

- T003, T004, T005, T006, T007, and T008 can run in parallel during setup
- T017, T018, and T019 can run in parallel once migration design is clear
- T025 and T026 can run in parallel after `src/lib/production.ts` interfaces are defined
- T037 and T040 can run in parallel after production reservation read queries exist
- T058, T059, and T060 can run in parallel during polish
- Browser smoke checks for `/production`, `/orders`, `/inventory`, and `/customers/:id` can be split once all stories are implemented

---

## Parallel Example: User Story 1

```bash
Task: "Create production order form component in src/components/ProductionOrderDialog.tsx"
Task: "Create production reservation picker component for eligible order items in src/components/ProductionReservationPicker.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "Create production order detail component showing linked customer orders, reservations, and stage history in src/components/ProductionOrderDetails.tsx"
Task: "Display linked production order and current production stage for each customer order item in src/routes/_authenticated/customers_.$id.tsx"
```

## Parallel Example: Polish

```bash
Task: "Update dashboard production/order/stock indicators to reflect production reservations and surplus in src/routes/_authenticated/dashboard.tsx"
Task: "Update production-related labels and Portuguese UX copy in src/lib/production-status.ts"
Task: "Update generated route tree if required in src/routeTree.gen.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational schema, helpers, RLS, route shell
3. Complete Phase 3: User Story 1
4. Validate the 50-unit order reserved inside a 100-unit production order
5. Stop and demo MVP if production planning visibility is enough for review

### Incremental Delivery

1. Setup + Foundational -> database and navigation support production orders
2. US1 -> larger production order can reserve customer order items
3. US2 -> production board controls production stages separately from commercial orders
4. US3 -> completion fulfills customer quantities and adds confirmed surplus to stock
5. Polish -> dashboard, mobile/browser verification, Supabase checks, deploy readiness

### Risk Controls

- Do not remove existing order behavior until migration and reservation checks are validated.
- Keep production and commercial statuses visually distinct in UI copy.
- Do not expose planned surplus as available stock before production completion.
- Treat duplicate completion prevention as a release blocker.
- Validate ADMIN/Colaborador behavior before sharing the feature with operational users.

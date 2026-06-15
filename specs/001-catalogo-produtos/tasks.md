# Tasks: Catalogo de Produtos

**Input**: Design documents from `/specs/001-catalogo-produtos/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/catalog-ui.md, quickstart.md

**Tests**: No automated tests were explicitly requested in the specification. Include validation tasks for lint, build, role enforcement, Supabase RLS, upload behavior, and mobile UI.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Every task includes exact file paths

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify project setup and ignore/config coverage before implementation.

- [x] T001 Verify `.gitignore` includes Node/Vite/Supabase local artifacts in `.gitignore`
- [x] T002 Verify `.prettierignore` covers generated/build artifacts in `.prettierignore`
- [x] T003 Verify ESLint ignore coverage for generated/build artifacts in `eslint.config.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database, storage, role, and shared client foundations that MUST be complete before user stories.

**CRITICAL**: No user story work can begin until this phase is complete.

- [x] T004 Create Supabase migration for profiles, unit measures, product catalog fields, product image bucket, grants, and RLS policies in `supabase/migrations/`
- [x] T005 Update generated Supabase table/storage types for `profiles`, `unit_measures`, and new `products` fields in `src/integrations/supabase/types.ts`
- [x] T006 Implement role helper functions for ADMIN/Colaborador checks in `src/lib/roles.ts`
- [x] T007 Implement catalog data helpers for products, units, image upload paths, and validation constants in `src/lib/product-catalog.ts`
- [x] T008 Add catalog navigation item and mobile-aware sidebar behavior in `src/routes/_authenticated/route.tsx`
- [x] T009 Validate Supabase policies block Colaborador mutations for products, units, and product images using `specs/001-catalogo-produtos/quickstart.md`

**Checkpoint**: Schema, storage, role helpers, navigation, and RLS are ready.

---

## Phase 3: User Story 1 - Cadastrar produto no catalogo (Priority: P1) MVP

**Goal**: ADMIN can create a complete active product with uploaded image, name, controlled unit measure, and positive price.

**Independent Test**: Sign in as ADMIN, open `/catalog`, create a product with image/name/unit/price, and verify it appears in the catalog with all required data.

### Implementation for User Story 1

- [X] T010 [P] [US1] Create reusable product form dialog with upload, name, unit, price, and validation states in `src/components/ProductCatalogDialog.tsx`
- [X] T011 [P] [US1] Create authenticated catalog route shell and product query loading/empty/error states in `src/routes/_authenticated/catalog.tsx`
- [X] T012 [US1] Implement ADMIN-only product creation flow using `ProductCatalogDialog` in `src/routes/_authenticated/catalog.tsx`
- [X] T013 [US1] Implement direct product image upload and saved image path handling in `src/lib/product-catalog.ts`
- [X] T014 [US1] Implement controlled unit selection and ADMIN unit creation flow in `src/components/ProductCatalogDialog.tsx`
- [X] T015 [US1] Show clear validation feedback for missing image, missing name, missing unit, and invalid price in `src/components/ProductCatalogDialog.tsx`
- [x] T016 [US1] Verify ADMIN product creation and required field validation using `specs/001-catalogo-produtos/quickstart.md`

**Checkpoint**: MVP creation flow is functional and independently testable.

---

## Phase 4: User Story 2 - Consultar catalogo em aparelhos moveis (Priority: P2)

**Goal**: ADMIN and Colaborador can view product images, names, units, and prices comfortably on mobile.

**Independent Test**: Sign in as ADMIN or Colaborador, open `/catalog` on a narrow viewport, and verify catalog cards are readable with no horizontal scrolling or overlapping controls.

### Implementation for User Story 2

- [X] T017 [P] [US2] Implement responsive product card/list layout for desktop and mobile in `src/routes/_authenticated/catalog.tsx`
- [X] T018 [P] [US2] Implement product image rendering with stable aspect ratio and fallback/error states in `src/routes/_authenticated/catalog.tsx`
- [X] T019 [US2] Hide disabled administrative controls from Colaborador while preserving read-only catalog access in `src/routes/_authenticated/catalog.tsx`
- [X] T020 [US2] Tune responsive spacing, touch targets, and text wrapping for catalog UI in `src/routes/_authenticated/catalog.tsx`
- [x] T021 [US2] Verify mobile catalog behavior against `contracts/catalog-ui.md` and `quickstart.md`

**Checkpoint**: Catalog consultation works for both roles and is mobile-friendly.

---

## Phase 5: User Story 3 - Manter dados basicos do produto (Priority: P3)

**Goal**: ADMIN can edit existing product data and inactivate products without deleting history.

**Independent Test**: Sign in as ADMIN, edit an existing product, verify it updates without duplication, inactivate it, and verify it is preserved but not available as active.

### Implementation for User Story 3

- [X] T022 [US3] Add edit mode support to `ProductCatalogDialog` in `src/components/ProductCatalogDialog.tsx`
- [X] T023 [US3] Implement ADMIN-only product update flow in `src/routes/_authenticated/catalog.tsx`
- [X] T024 [US3] Implement explicit product inactivation/reactivation controls in `src/routes/_authenticated/catalog.tsx`
- [X] T025 [US3] Ensure inactive products remain preserved and visually distinguishable in admin context in `src/routes/_authenticated/catalog.tsx`
- [x] T026 [US3] Verify Colaborador cannot edit, create units, or inactivate products using `specs/001-catalogo-produtos/quickstart.md`
- [x] T027 [US3] Verify product edit and inactivation behavior using `specs/001-catalogo-produtos/quickstart.md`

**Checkpoint**: Product maintenance flow is complete without destructive delete.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, type generation consistency, and documentation alignment.

- [X] T028 Update catalog documentation notes if implementation decisions differ from plan in `specs/001-catalogo-produtos/quickstart.md`
- [X] T029 Run `bun run lint` and fix issues in affected files
- [x] T030 Run `bun run build` and fix TypeScript/build issues in affected files
- [x] T031 Run browser verification for `/catalog` desktop and mobile states
- [X] T032 Confirm no product catalog changes alter WhatsApp, order kanban, or stock reservation behavior in `src/routes/_authenticated/orders.tsx` and `src/routes/_authenticated/inventory.tsx`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup; blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational; MVP.
- **User Story 2 (Phase 4)**: Depends on Foundational and benefits from US1 data, but can be developed after route/data query exists.
- **User Story 3 (Phase 5)**: Depends on US1 form/data flow.
- **Polish (Phase 6)**: Depends on selected user stories being complete.

### User Story Dependencies

- **US1**: First deliverable; creates usable product catalog data.
- **US2**: Can proceed after catalog route/query exists; validates mobile/read-only experience.
- **US3**: Requires product create/query foundation from US1.

### Within Each User Story

- Shared schema and RLS before UI mutations.
- Data helpers before route mutation logic.
- UI validation before manual verification.
- Story complete before moving to next priority unless deliberately parallelized.

## Parallel Opportunities

- T001, T002, T003 can be reviewed independently.
- T006 and T007 can run after T004 is drafted, but final typing depends on T005.
- T010 and T011 can run in parallel once foundational helpers exist.
- T017 and T018 can run in parallel because they focus on separate UI concerns.

## Parallel Example: User Story 1

```text
Task: "Create reusable product form dialog with upload, name, unit, price, and validation states in src/components/ProductCatalogDialog.tsx"
Task: "Create authenticated catalog route shell and product query loading/empty/error states in src/routes/_authenticated/catalog.tsx"
```

## Parallel Example: User Story 2

```text
Task: "Implement responsive product card/list layout for desktop and mobile in src/routes/_authenticated/catalog.tsx"
Task: "Implement product image rendering with stable aspect ratio and fallback/error states in src/routes/_authenticated/catalog.tsx"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup and Foundational phases.
2. Complete US1 product creation.
3. Validate ADMIN can create a product with uploaded image, controlled unit, and price.
4. Stop and verify before expanding to mobile read-only and edit/inactivation flows.

### Incremental Delivery

1. US1: ADMIN product creation.
2. US2: responsive catalog consultation for ADMIN and Colaborador.
3. US3: edit and inactivation.
4. Polish: lint, build, browser verification, and regression checks.

## Notes

- [P] tasks use different files or independent concerns.
- Every user story remains independently testable through `quickstart.md`.
- Do not implement destructive product deletion; use active/inactive status.
- Preserve existing stock fields and triggers on `products`.
- Do not expose service role secrets to the browser.

# Tasks: Preparacao para Hospedagem na Vercel

**Input**: Design documents from `/specs/003-vercel-deploy-prep/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/deployment-readiness.md, quickstart.md

**Tests**: No TDD suite was requested. This feature uses focused verification tasks for build readiness, Vercel Preview configuration, current Supabase connectivity, authentication, ADMIN demo access, authorization, WhatsApp screen access, order/stock smoke checks, published routing, and mobile usability.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm current project state and deployment context before making hosting changes.

- [X] T001 Verify active feature context points to `specs/003-vercel-deploy-prep` in `.specify/feature.json`
- [X] T002 Verify `AGENTS.md` references `specs/003-vercel-deploy-prep/plan.md` between Spec Kit markers
- [X] T003 [P] Review current runtime and build scripts in `package.json`, `.node-version`, and `.nvmrc`
- [X] T004 [P] Review current TanStack Start/Nitro configuration in `vite.config.ts`
- [X] T005 [P] Review deployment readiness contract in `specs/003-vercel-deploy-prep/contracts/deployment-readiness.md`
- [X] T006 [P] Confirm `.env` is ignored and no local credential files are staged by checking `.gitignore` and `git status --short`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared deployment configuration, environment documentation, and validation artifacts required before publishing any prototype URL.

**CRITICAL**: No user story should be considered complete until this phase is complete.

- [X] T007 Create or update Vercel deployment configuration in `vercel.json` only if required after validating TanStack Start/Nitro build behavior
- [X] T008 Add a prototype deployment checklist document in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [X] T009 Document required Vercel Preview environment variables for current Supabase data and forbidden secrets in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [X] T010 Document ADMIN demo-user expectations and indefinite access-until-new-decision review in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [X] T011 [P] Add or update a deploy readiness script entry in `package.json` for local verification if the existing scripts do not cover the quickstart checks
- [X] T012 [P] Confirm Node 24.x compatibility with local build using `package.json`, `.node-version`, `.nvmrc`, and `npm run build`
- [X] T013 Run local baseline checks from `specs/003-vercel-deploy-prep/quickstart.md`: `node ./node_modules/typescript/bin/tsc --noEmit`, `npx eslint .`, and `npm run build`

**Checkpoint**: Foundation ready - deployment user stories can now be implemented and verified.

---

## Phase 3: User Story 1 - Publicar prototipo acessivel ao cliente (Priority: P1) MVP

**Goal**: Provide a validated public prototype URL that the client can access outside the developer machine.

**Independent Test**: Open the public Vercel Preview URL in an anonymous browser session, reach the app login screen in under 10 seconds without Vercel-level protection, authenticate with an ADMIN demo user, and open the main CRM modules.

### Implementation for User Story 1

- [ ] T014 [US1] Link or confirm the repository/project connection to Vercel and document the Preview project target in `specs/003-vercel-deploy-prep/deployment-checklist.md` (blocked: Vercel integration returned `HTTP 401 token_expired`)
- [ ] T015 [US1] Configure required Vercel Preview environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the current connected Supabase project without committing `.env`
- [ ] T016 [US1] Trigger a Vercel Preview deployment from branch `003-vercel-deploy-prep` or from the current pushed branch and record the generated URL in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T017 [US1] Inspect the Vercel deployment result and record status, Preview target, commit/branch, and any build warnings in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T018 [US1] Verify anonymous access to the public Preview URL reaches the app login without Vercel-level protection and does not expose operational data, then record evidence in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T019 [US1] Verify ADMIN demo-user login on the published Preview URL and record the tested role in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T020 [US1] Verify published navigation to `/dashboard`, `/customers`, `/catalog`, `/orders`, `/inventory`, and `/chat` in the browser
- [ ] T021 [US1] Verify direct refresh or direct URL access to `/customers` on the published URL works after login or blocks correctly when anonymous

**Checkpoint**: User Story 1 delivers a public Vercel Preview prototype candidate URL protected by app login.

---

## Phase 4: User Story 2 - Validar ambiente de demonstracao (Priority: P2)

**Goal**: Ensure the published Vercel Preview environment uses correct configuration and current controlled Supabase data, without broken screens, missing backend access, or unclear deploy status.

**Independent Test**: Run the pre-share validation checklist against the Vercel Preview URL and confirm all backend-dependent modules load from the current connected Supabase project without client-visible technical errors.

### Implementation for User Story 2

- [ ] T022 [US2] Verify Vercel Preview environment variables are scoped to Preview for the intended branch and current Supabase project, then document the scope in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T023 [US2] Verify backend connectivity in the published app by loading controlled customer and catalog data from current Supabase through `/customers` and `/catalog`
- [ ] T024 [US2] Verify the published `/orders` kanban page loads without mutating order status, reservations, delivery, cancellation, or stock
- [ ] T025 [US2] Verify the published `/inventory` page loads without changing stock totals or reserved quantities
- [ ] T026 [US2] Verify the published `/chat` screen opens without changing WhatsApp messages, outbound sends, inbound webhook behavior, or provider identifiers
- [ ] T027 [US2] Check browser console and visible UI on the published URL for client-facing technical errors and record any known limitations in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T028 [US2] Validate mobile viewport behavior for `/dashboard`, `/customers`, and one form-heavy flow, then record whether horizontal overflow or blocked navigation exists in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T029 [US2] Update `specs/003-vercel-deploy-prep/quickstart.md` to reflect public Vercel Preview, current Supabase data, and ADMIN demo-user validation

**Checkpoint**: User Stories 1 and 2 both work independently and the URL is validated for demonstration quality.

---

## Phase 5: User Story 3 - Proteger o prototipo durante avaliacao (Priority: P3)

**Goal**: Preserve basic security and access control while the prototype is shared with the client.

**Independent Test**: Attempt direct anonymous access to protected routes, verify the ADMIN demo user can enter, and confirm access remains active until a responsible user records a new access decision.

### Implementation for User Story 3

- [ ] T030 [US3] Verify anonymous direct access to `/dashboard`, `/customers`, `/catalog`, `/orders`, `/inventory`, and `/chat` does not expose operational data on the published URL
- [ ] T031 [US3] Verify ADMIN demo-user access on the published Preview URL matches expected administrative demo behavior and document result in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T032 [US3] Verify Colaborador access behavior remains unchanged on the published Preview URL if a Colaborador test user is available, otherwise document that the client demo account is ADMIN in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [X] T033 [US3] Search repository configuration and deployment artifacts for accidental references to service-role keys, database passwords, Vercel tokens, WhatsApp secrets, or committed `.env` values
- [ ] T034 [US3] Document that prototype access remains active indefinitely until a new revoke, rotate, or replace decision is recorded in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [ ] T035 [US3] Define the final Preview share decision in `specs/003-vercel-deploy-prep/deployment-checklist.md`, including public Preview URL, validated timestamp, ADMIN demo-user role, known limitations, and whether it is safe to send to the client

**Checkpoint**: All user stories are independently functional and the prototype can be shared only if the final decision is safe.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final cleanup, verification, and documentation alignment.

- [X] T036 [P] Run TypeScript check with `node ./node_modules/typescript/bin/tsc --noEmit`
- [X] T037 [P] Run project lint with `npx eslint .`
- [X] T038 Run production build with `npm run build`
- [X] T039 Verify no Supabase migrations are required for this feature using `npx supabase migration list --linked`
- [X] T040 Verify `git status --short` does not include `.env`, `.vercel/project.json` with sensitive data, or generated secrets
- [ ] T041 Verify `specs/003-vercel-deploy-prep/deployment-checklist.md` has no unresolved blocking failures before sharing the public Vercel Preview URL
- [ ] T042 Review `specs/003-vercel-deploy-prep/quickstart.md` and `specs/003-vercel-deploy-prep/contracts/deployment-readiness.md` for consistency with the actual deployment result

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - blocks all user stories
- **User Stories (Phase 3+)**: Depend on Foundational phase completion
- **Polish (Phase 6)**: Depends on desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - MVP for a public Vercel Preview prototype candidate URL
- **User Story 2 (P2)**: Can start after Foundational, but is most useful after US1 provides a preview URL
- **User Story 3 (P3)**: Can start after Foundational and can run partly in parallel with US2 once a preview URL exists

### Within Each User Story

- Preview deployment target and env vars before preview validation
- Public Preview URL before browser smoke tests
- Browser smoke tests before final share decision
- Security/access verification before sending the URL to the client

### Parallel Opportunities

- T003, T004, T005, and T006 can run in parallel during setup
- T011 and T012 can run in parallel after T007-T010 are clear
- US2 smoke checks for `/orders`, `/inventory`, and `/chat` can be run in parallel after the published URL exists
- US3 role checks can run in parallel if separate ADMIN and Colaborador test sessions are available
- T036 and T037 can run in parallel during polish

---

## Parallel Example: User Story 2

```bash
# Parallel browser smoke checks once the preview URL exists:
Task: "Verify the published /orders kanban page loads without mutating order status, reservations, delivery, cancellation, or stock"
Task: "Verify the published /inventory page loads without changing stock totals or reserved quantities"
Task: "Verify the published /chat screen opens without changing WhatsApp messages, outbound sends, inbound webhook behavior, or provider identifiers"
```

## Parallel Example: User Story 3

```bash
# Parallel access checks if two role sessions are available:
Task: "Verify ADMIN demo-user access on the published Preview URL matches expected administrative demo behavior"
Task: "Verify Colaborador access behavior remains unchanged on the published Preview URL if a Colaborador test user is available"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. Stop and validate that a public Vercel Preview URL can be opened, blocks anonymous data access, and works after ADMIN demo login

### Incremental Delivery

1. Setup + Foundational -> deploy readiness checklist and local build baseline
2. US1 -> public Preview URL created and ADMIN authenticated navigation verified
3. US2 -> current Supabase data, module, mobile, and known-limitation validation
4. US3 -> anonymous access, ADMIN role behavior, secret exposure, and indefinite access decision
5. Polish -> final checks and documentation consistency

### Notes

- [P] tasks = different files or independent browser checks
- [US1], [US2], and [US3] map to prioritized user stories in `spec.md`
- This feature should not alter Supabase schema, WhatsApp provider behavior, order kanban rules, or inventory accounting
- Do not send the prototype URL to the client until all blocking checklist items pass

# Tasks: Integracao WhatsApp por QR Code

**Input**: Design documents from `/specs/005-whatsapp-qr-chat/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/whatsapp-chat.md, quickstart.md

**Tests**: This feature touches authentication, authorization, WhatsApp session behavior, webhook security, outbound/inbound text and media messages, and customer linking. The project currently relies on static checks and focused smoke verification, so verification tasks are included in each relevant phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare existing WhatsApp module, environment, and type generation for the updated QR, webhook, media, and customer-linking scope.

- [X] T001 Review current WhatsApp chat, sender, webhook, role, customer, and Supabase type files in `src/routes/_authenticated/chat.tsx`, `src/lib/whatsapp.functions.ts`, `src/routes/api/public/webhooks/whatsapp.ts`, `src/lib/roles.ts`, `src/lib/customer.ts`, and `src/integrations/supabase/types.ts`
- [X] T002 [P] Confirm required server-side WhatsApp variables are documented in `specs/005-whatsapp-qr-chat/quickstart.md`, including `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`, `WHATSAPP_WEBHOOK_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY`
- [X] T003 [P] Add implementation notes placeholder for provider behavior, webhook secret validation, media limitations, and manual QR verification outcomes in `specs/005-whatsapp-qr-chat/implementation-notes.md`
- [X] T004 Confirm local Supabase CLI linkage and remote migration status before schema changes using `supabase/migrations/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database, authorization, provider service boundaries, webhook security, media storage metadata, and shared helpers required before any user story can be safely implemented.

**CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Create WhatsApp QR/session migration for `whatsapp_sessions`, `whatsapp_qr_attempts`, conversation metadata, message status/type fields, indexes, grants, and RLS in `supabase/migrations/20260617120000_whatsapp_qr_chat.sql`
- [X] T006 Add `message_attachments` table with image/audio/document metadata, indexes, grants, and RLS in `supabase/migrations/20260617120000_whatsapp_qr_chat.sql`
- [X] T007 Add duplicate-safe provider message constraints, normalized phone indexes, and no-auto-customer webhook behavior support in `supabase/migrations/20260617120000_whatsapp_qr_chat.sql`
- [X] T008 Add role helper functions for WhatsApp session actions, all-conversation chat visibility, and chat customer create/link permissions in `src/lib/roles.ts`
- [X] T009 Regenerate Supabase TypeScript types after migration in `src/integrations/supabase/types.ts`
- [X] T010 Create shared WhatsApp phone normalization and display helpers in `src/lib/whatsapp-format.ts`
- [X] T011 Create user-safe WhatsApp status, message type, and attachment label mappings in `src/lib/whatsapp-status.ts`
- [X] T012 Create server-side Evolution API client wrapper for connection state, QR connect, logout, send text, send media, and media metadata handling in `src/lib/evolution-api.ts`
- [X] T013 Create server-side WhatsApp session service functions with ADMIN enforcement in `src/lib/whatsapp-session.ts`
- [X] T014 Create server-side WhatsApp conversation/message service functions for listing conversations, fetching messages, saving message statuses, and saving attachments in `src/lib/whatsapp-conversations.ts`
- [X] T015 Create server-side WhatsApp media helper for validating image/audio/document metadata and protecting provider URLs/secrets in `src/lib/whatsapp-media.ts`
- [X] T016 Create customer linking service functions for simplified create, duplicate lookup, and conversation linking by ADMIN or Colaborador in `src/lib/whatsapp-customers.ts`
- [X] T017 Harden server function input validation to use current TanStack validator API in `src/lib/whatsapp.functions.ts`
- [X] T018 Add webhook shared-secret validation helper that rejects invalid requests before persistence in `src/routes/api/public/webhooks/whatsapp.ts`
- [X] T019 Verify RLS and server-side permission behavior for WhatsApp session, QR attempt, conversation, message, and attachment tables in `supabase/migrations/20260617120000_whatsapp_qr_chat.sql`
- [X] T020 Verify no Evolution API secrets, webhook secrets, provider media URLs with credentials, or Supabase service role keys are referenced from client-side code in `src/routes/_authenticated/chat.tsx`, `src/lib/whatsapp-session.ts`, `src/lib/evolution-api.ts`, and `src/lib/whatsapp-media.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin.

---

## Phase 3: User Story 1 - Conectar WhatsApp por QR Code (Priority: P1) MVP

**Goal**: ADMIN can see WhatsApp connection state, generate a QR Code, connect/reconnect, and disconnect the company WhatsApp session while Colaborador is blocked from session actions.

**Independent Test**: Open `/chat` as ADMIN with no active session, start QR connection, scan with the company phone, confirm connected state and conversation access; then verify Colaborador can view chat but cannot connect/reconnect/disconnect.

### Implementation for User Story 1

- [X] T021 [P] [US1] Create reusable QR connection panel component in `src/components/WhatsappConnectionPanel.tsx`
- [X] T022 [US1] Implement server function to fetch synchronized WhatsApp session status in `src/lib/whatsapp-session.ts`
- [X] T023 [US1] Implement server function to start QR Code connection attempt and persist attempt state in `src/lib/whatsapp-session.ts`
- [X] T024 [US1] Implement server function to disconnect/logout the active WhatsApp session in `src/lib/whatsapp-session.ts`
- [X] T025 [US1] Render connection state, QR Code, expiry, refresh, reconnect, and disconnect UI in `src/components/WhatsappConnectionPanel.tsx`
- [X] T026 [US1] Integrate the connection panel at the top of the Chat WhatsApp screen in `src/routes/_authenticated/chat.tsx`
- [X] T027 [US1] Block session actions for Colaborador in UI and server functions in `src/components/WhatsappConnectionPanel.tsx` and `src/lib/whatsapp-session.ts`
- [X] T028 [US1] Poll or refetch connection state after QR generation until connected, failed, expired, or disconnected in `src/routes/_authenticated/chat.tsx`
- [X] T029 [US1] Add clear empty/disconnected states that prevent message sending until connected in `src/routes/_authenticated/chat.tsx`
- [ ] T030 [US1] Verify ADMIN QR flow with configured Evolution API and document result in `specs/005-whatsapp-qr-chat/implementation-notes.md`
- [ ] T031 [US1] Verify Colaborador can view chat but cannot connect, reconnect, or disconnect WhatsApp in `src/components/WhatsappConnectionPanel.tsx` and `src/lib/whatsapp-session.ts`

**Checkpoint**: User Story 1 is independently functional and can be demoed as the MVP.

---

## Phase 4: User Story 2 - Atender conversas no Chat WhatsApp (Priority: P2)

**Goal**: Users can view all recent conversations, open a conversation, read chronological text/media messages, and send text, image, audio, and document messages with visible pending/sent/failed states.

**Independent Test**: Open `/chat` with a connected session as ADMIN or Colaborador, select a conversation, confirm message history direction/order and media previews, send text/image/audio/document messages, and confirm status transitions or failure feedback.

### Implementation for User Story 2

- [X] T032 [P] [US2] Create responsive conversation list component with preview, message type, phone/name, latest activity, unread state, and unlinked indicator in `src/components/WhatsappConversationList.tsx`
- [X] T033 [P] [US2] Create responsive message thread component with inbound/outbound layout, status display, and text/image/audio/document rendering in `src/components/WhatsappMessageThread.tsx`
- [X] T034 [P] [US2] Create message composer component with text input, image/audio/document attach controls, disabled state, sending state, and failed-connection state in `src/components/WhatsappMessageComposer.tsx`
- [X] T035 [US2] Replace inline conversation list markup with `WhatsappConversationList` in `src/routes/_authenticated/chat.tsx`
- [X] T036 [US2] Replace inline message rendering and composer markup with `WhatsappMessageThread` and `WhatsappMessageComposer` in `src/routes/_authenticated/chat.tsx`
- [X] T037 [US2] Update conversation query to include display name, latest preview, latest message type, unread count, normalized phone, provider chat id, and linked customer in `src/routes/_authenticated/chat.tsx`
- [X] T038 [US2] Update message query to include message type, attachments, status, external id, failure reason, sent_by, delivered_at, and failed_at in `src/routes/_authenticated/chat.tsx`
- [X] T039 [US2] Refactor outbound text send flow to create pending local message, call provider server function, then update sent or failed status in `src/lib/whatsapp.functions.ts`
- [X] T040 [US2] Add outbound image/audio/document send flow with attachment metadata, provider send call, and status updates in `src/lib/whatsapp.functions.ts`
- [X] T041 [US2] Update Chat UI to show user-friendly delivery feedback for pending, sent, failed, and received messages in `src/components/WhatsappMessageThread.tsx`
- [X] T042 [US2] Harden inbound webhook to require shared secret before persistence in `src/routes/api/public/webhooks/whatsapp.ts`
- [X] T043 [US2] Harden inbound webhook normalization, deduplication, status persistence, media attachment persistence, and conversation metadata updates in `src/routes/api/public/webhooks/whatsapp.ts`
- [X] T044 [US2] Preserve existing `?phone=` customer-to-chat opening behavior while using normalized phone lookup in `src/routes/_authenticated/chat.tsx`
- [ ] T045 [US2] Verify outbound text, image, audio, and document send success and provider failure behavior in `src/lib/whatsapp.functions.ts` and `src/routes/_authenticated/chat.tsx`
- [ ] T046 [US2] Verify inbound webhook rejects invalid/missing secret without mutating conversations, messages, attachments, or customers in `src/routes/api/public/webhooks/whatsapp.ts`
- [ ] T047 [US2] Verify inbound webhook with valid secret creates one received message per external provider id and persists media attachments in `src/routes/api/public/webhooks/whatsapp.ts`
- [ ] T048 [US2] Verify ADMIN and Colaborador both see all conversations in `src/routes/_authenticated/chat.tsx`
- [ ] T049 [US2] Verify mobile chat layout has no horizontal scrolling and keeps list/thread/composer/media controls usable in `src/routes/_authenticated/chat.tsx`

**Checkpoint**: User Stories 1 and 2 work independently: connection state remains usable, and text/media chat operations work when connected.

---

## Phase 5: User Story 3 - Salvar contato como cliente pelo chat (Priority: P3)

**Goal**: ADMIN and Colaborador can create a simplified customer from an unlinked WhatsApp conversation or link to an existing customer without duplicate phone records; webhook never creates customers automatically.

**Independent Test**: Open an unlinked conversation as ADMIN or Colaborador, save it as a customer using phone and editable name, confirm conversation becomes linked; repeat with an existing phone and confirm duplicate creation is blocked in favor of linking.

### Implementation for User Story 3

- [X] T050 [P] [US3] Create simplified customer dialog for WhatsApp conversations in `src/components/WhatsappCustomerDialog.tsx`
- [X] T051 [P] [US3] Create customer search/link UI for existing customers by normalized phone/name in `src/components/WhatsappCustomerLinker.tsx`
- [X] T052 [US3] Implement duplicate customer lookup by normalized WhatsApp phone in `src/lib/whatsapp-customers.ts`
- [X] T053 [US3] Implement simplified customer creation from conversation with phone and editable name for ADMIN and Colaborador in `src/lib/whatsapp-customers.ts`
- [X] T054 [US3] Implement conversation-to-existing-customer linking for ADMIN and Colaborador in `src/lib/whatsapp-customers.ts`
- [X] T055 [US3] Add "Salvar como cliente" and "Vincular cliente existente" actions for unlinked conversations in `src/routes/_authenticated/chat.tsx`
- [X] T056 [US3] Update chat header and conversation list to show linked customer identity immediately after create/link in `src/routes/_authenticated/chat.tsx`
- [X] T057 [US3] Remove automatic customer creation from inbound webhook so unknown phones create/update only conversations in `src/routes/api/public/webhooks/whatsapp.ts`
- [ ] T058 [US3] Verify simplified creation requires phone/name, blocks duplicate phone creation, and links the conversation in `src/components/WhatsappCustomerDialog.tsx` and `src/lib/whatsapp-customers.ts`
- [ ] T059 [US3] Verify ADMIN and Colaborador can both create and link customers from chat in `src/lib/roles.ts`, `src/lib/whatsapp-customers.ts`, and `src/routes/_authenticated/chat.tsx`
- [ ] T060 [US3] Verify valid inbound webhook for unknown phone creates conversation only and does not create customer in `src/routes/api/public/webhooks/whatsapp.ts`

**Checkpoint**: User Stories 1, 2, and 3 work independently: unlinked conversations can become customer records or be linked without duplicates, and webhook does not create customers automatically.

---

## Phase 6: User Story 4 - Acessar aba do cliente a partir do chat (Priority: P4)

**Goal**: Users can open the linked customer detail directly from a chat conversation and return to the chat context without losing the active conversation.

**Independent Test**: Open a linked conversation, click customer access, confirm the correct `/customers/$id` page opens; return to chat and confirm the previous conversation context is preserved.

### Implementation for User Story 4

- [X] T061 [P] [US4] Add chat-origin navigation metadata support for customer links in `src/routes/_authenticated/chat.tsx`
- [X] T062 [US4] Add "Abrir cliente" action for linked conversations in the chat header in `src/routes/_authenticated/chat.tsx`
- [X] T063 [US4] Add clear create/link prompt instead of customer navigation for unlinked conversations in `src/routes/_authenticated/chat.tsx`
- [X] T064 [US4] Preserve return-to-chat context from customer detail using phone or conversation search params in `src/routes/_authenticated/customers_.$id.tsx`
- [ ] T065 [US4] Verify linked customer detail opens the correct record from chat and returning to `/chat` restores the conversation in `src/routes/_authenticated/chat.tsx` and `src/routes/_authenticated/customers_.$id.tsx`
- [ ] T066 [US4] Verify customer detail access does not alter orders, production, inventory, catalog, or WhatsApp message records in `src/routes/_authenticated/customers_.$id.tsx`

**Checkpoint**: All user stories are independently functional.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, documentation, security hardening, and deployment readiness.

- [X] T067 [P] Update feature implementation notes with final provider behavior, webhook secret behavior, media support, limitations, and manual QR verification results in `specs/005-whatsapp-qr-chat/implementation-notes.md`
- [X] T068 [P] Update Vercel/Supabase environment variable checklist for WhatsApp QR/session/webhook/media needs in `specs/003-vercel-deploy-prep/deployment-checklist.md`
- [X] T069 Run `npm run typecheck` and fix issues in affected files under `src/`
- [X] T070 Run `npm run lint` and fix new lint errors in affected files under `src/`
- [X] T071 Run `npm run build` and confirm Vercel output remains valid for deployment
- [X] T072 Apply or verify Supabase migrations and regenerate types for `src/integrations/supabase/types.ts`
- [ ] T073 Verify the full quickstart flow from QR connection through text/media chat, webhook secret rejection, customer creation/linking, customer detail navigation, and webhook handling using `specs/005-whatsapp-qr-chat/quickstart.md`
- [ ] T074 Verify unauthorized direct access to `/chat` and WhatsApp server functions does not expose conversations, QR payloads, attachments, webhook secrets, or provider credentials in `src/routes/_authenticated/chat.tsx`, `src/lib/whatsapp-session.ts`, `src/lib/whatsapp-media.ts`, and `src/routes/api/public/webhooks/whatsapp.ts`
- [ ] T075 Verify production, orders, inventory, catalog, and dashboard behavior remain unchanged after WhatsApp feature changes in `src/routes/_authenticated/production.tsx`, `src/routes/_authenticated/orders.tsx`, `src/routes/_authenticated/inventory.tsx`, `src/routes/_authenticated/catalog.tsx`, and `src/routes/_authenticated/dashboard.tsx`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - blocks all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational - MVP
- **User Story 2 (Phase 4)**: Depends on Foundational and benefits from US1 connection state
- **User Story 3 (Phase 5)**: Depends on Foundational and conversation UI from US2
- **User Story 4 (Phase 6)**: Depends on customer link state from US3
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **US1 - Conectar WhatsApp por QR Code**: Can start after Foundational; no dependency on other user stories
- **US2 - Atender conversas no Chat WhatsApp**: Can start after Foundational; can be mocked without a live connected session, but final verification uses US1
- **US3 - Salvar contato como cliente pelo chat**: Depends on conversation selection/data from US2
- **US4 - Acessar aba do cliente a partir do chat**: Depends on linked customer state from US3

### Within Each User Story

- Schema/types and shared server helpers before UI
- Server functions before client components that call them
- Media metadata handling before media UI
- UI integration before smoke verification
- Security/role verification before moving to the next story checkpoint

### Parallel Opportunities

- T002 and T003 can run in parallel after T001
- T010, T011, T012, T014, T015, and T016 can run in parallel after the migration shape is defined
- T021 can run while T022-T024 server functions are being implemented
- T032, T033, and T034 can run in parallel during US2
- T050 and T051 can run in parallel during US3
- T067 and T068 can run in parallel during polish

---

## Parallel Example: User Story 1

```text
Task: "Create reusable QR connection panel component in src/components/WhatsappConnectionPanel.tsx"
Task: "Implement server function to fetch synchronized WhatsApp session status in src/lib/whatsapp-session.ts"
Task: "Implement server function to start QR Code connection attempt and persist attempt state in src/lib/whatsapp-session.ts"
```

---

## Parallel Example: User Story 2

```text
Task: "Create responsive conversation list component with preview, message type, phone/name, latest activity, unread state, and unlinked indicator in src/components/WhatsappConversationList.tsx"
Task: "Create responsive message thread component with inbound/outbound layout, status display, and text/image/audio/document rendering in src/components/WhatsappMessageThread.tsx"
Task: "Create message composer component with text input, image/audio/document attach controls, disabled state, sending state, and failed-connection state in src/components/WhatsappMessageComposer.tsx"
```

---

## Parallel Example: User Story 3

```text
Task: "Create simplified customer dialog for WhatsApp conversations in src/components/WhatsappCustomerDialog.tsx"
Task: "Create customer search/link UI for existing customers by normalized phone/name in src/components/WhatsappCustomerLinker.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. Stop and validate QR connection, connected/disconnected states, and ADMIN/Colaborador behavior
5. Demo the connected-state flow before expanding chat behavior

### Incremental Delivery

1. Setup + Foundation -> schema, helpers, authorization, media metadata, webhook secret, and provider boundaries ready
2. US1 -> QR connection visible and secure
3. US2 -> all conversations, text/media messages, sending, webhook validation, and message history usable
4. US3 -> WhatsApp contact becomes customer manually without duplicates
5. US4 -> chat opens customer context directly
6. Polish -> full quickstart validation and deployment readiness

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. One developer handles server/provider session work for US1
3. One developer handles chat components and media UI for US2 after shared data shape is stable
4. One developer handles customer linking dialogs/services for US3
5. Integrate US4 after customer linking is validated

---

## Notes

- [P] tasks are different files or can proceed without depending on incomplete task output.
- This feature intentionally avoids hosting a persistent WhatsApp Web client inside the app process; Evolution API remains the provider boundary.
- Commit after each phase or logical group.
- Do not expose `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`, `EVOLUTION_API_URL`, `WHATSAPP_WEBHOOK_SECRET`, media provider credentials, or `SUPABASE_SERVICE_ROLE_KEY` to client bundles.
- Keep order, production, stock, catalog, and dashboard behavior unchanged except for customer context navigation from chat.

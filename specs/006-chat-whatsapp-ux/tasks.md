# Tasks: UX/UI do Chat WhatsApp

**Input**: Design documents from `/specs/006-chat-whatsapp-ux/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/whatsapp-chat-ui.md, quickstart.md

**Tests**: Focused verification tasks are included for role visibility, WhatsApp chat behavior, responsive layout, and quickstart validation. No automated test suite was requested for this UI-focused feature.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inspect current chat implementation and prepare shared UI helpers without changing behavior.

- [x] T001 Review current chat route state, query shape, and mobile behavior in `src/routes/_authenticated/chat.tsx`
- [x] T002 [P] Review current conversation list rendering and types in `src/components/WhatsappConversationList.tsx`
- [x] T003 [P] Review current message thread rendering and attachment handling in `src/components/WhatsappMessageThread.tsx`
- [x] T004 [P] Review current composer and connection panel constraints in `src/components/WhatsappMessageComposer.tsx` and `src/components/WhatsappConnectionPanel.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Create shared presentation primitives and data shaping that all stories depend on.

**CRITICAL**: No user story work can begin until this phase is complete.

- [x] T005 Create contact identity helpers for display name, secondary label, avatar fallback, and initials in `src/lib/whatsapp-contact-identity.ts`
- [x] T006 [P] Extend WhatsApp conversation UI types with identity/avatar/list metadata in `src/components/WhatsappConversationList.tsx`
- [x] T007 [P] Add reusable avatar/fallback component for WhatsApp contacts in `src/components/WhatsappContactAvatar.tsx`
- [x] T008 Add query projection for conversation identity fields and latest message metadata in `src/routes/_authenticated/chat.tsx`
- [x] T009 Validate ADMIN and Colaborador chat permissions remain unchanged in `src/routes/_authenticated/chat.tsx` and `src/components/WhatsappConnectionPanel.tsx`

**Checkpoint**: Foundation ready - user story implementation can now begin.

---

## Phase 3: User Story 1 - Navegar conversas como WhatsApp (Priority: P1) MVP

**Goal**: Make the conversation list recognizable, scannable, and similar to WhatsApp, with best available contact identity, avatar, latest message, time, unread indicator, and selected state.

**Independent Test**: Open `/chat` with existing conversations and verify that a user can identify and switch conversations from the list without losing context.

### Implementation for User Story 1

- [x] T010 [US1] Rebuild conversation row layout with avatar, primary name, secondary phone label, preview, time, unread count, and selected state in `src/components/WhatsappConversationList.tsx`
- [x] T011 [US1] Apply contact identity priority customer name, contact/display name, then phone fallback in `src/components/WhatsappConversationList.tsx`
- [x] T012 [US1] Add visual fallback for missing contact photo and failed avatar loading in `src/components/WhatsappContactAvatar.tsx`
- [x] T013 [US1] Improve empty conversation list state with sync/connect guidance in `src/components/WhatsappConversationList.tsx`
- [x] T014 [US1] Update chat sidebar header and sync button placement to be secondary to the conversation list in `src/routes/_authenticated/chat.tsx`
- [x] T015 [US1] Verify conversation list manually with at least linked, unlinked, unread, selected, and no-avatar conversations in `src/routes/_authenticated/chat.tsx`

**Checkpoint**: User Story 1 is fully functional and testable independently.

---

## Phase 4: User Story 2 - Ler mensagens com experiencia semelhante ao WhatsApp (Priority: P1)

**Goal**: Make the active conversation feel like WhatsApp with clear header, message bubbles, direction, timestamps, statuses, and readable attachments.

**Independent Test**: Open a conversation with inbound, outbound, failed, text, image, audio, and document messages and verify readability without extra instructions.

### Implementation for User Story 2

- [x] T016 [P] [US2] Create active chat header component with avatar, name, phone, customer state, and contextual actions in `src/components/WhatsappChatHeader.tsx`
- [x] T017 [US2] Integrate `WhatsappChatHeader` into the active conversation area in `src/routes/_authenticated/chat.tsx`
- [x] T018 [US2] Redesign inbound and outbound message bubbles with WhatsApp-like alignment, spacing, color, timestamps, and outbound status in `src/components/WhatsappMessageThread.tsx`
- [x] T019 [US2] Improve image, audio, document, missing-media, and failed-message presentation in `src/components/WhatsappMessageThread.tsx`
- [x] T020 [US2] Improve composer ergonomics with stable attachment preview, send button state, and no message overlap in `src/components/WhatsappMessageComposer.tsx`
- [x] T021 [US2] Verify message thread manually with text, image, audio, document, failed outbound, and empty conversation states in `src/components/WhatsappMessageThread.tsx`

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 - Rolar lista e conversa de forma independente (Priority: P2)

**Goal**: Ensure the list and active conversation have independent scrolling on desktop and a clear list/conversation navigation model on mobile.

**Independent Test**: Use a long conversation list and long message history; scroll each area separately on desktop and switch between list and conversation on mobile without overlap or horizontal scroll.

### Implementation for User Story 3

- [x] T022 [US3] Refactor `/chat` page shell to a fixed-height chat workspace with independent sidebar and thread scroll containers in `src/routes/_authenticated/chat.tsx`
- [x] T023 [US3] Preserve selected conversation and list visibility while switching active conversations on desktop in `src/routes/_authenticated/chat.tsx`
- [x] T024 [US3] Add mobile list/conversation mode with clear back action from active conversation to list in `src/routes/_authenticated/chat.tsx`
- [x] T025 [US3] Keep active chat header and composer stable while only the message history scrolls in `src/routes/_authenticated/chat.tsx`
- [x] T026 [US3] Add new-message-while-reading behavior or non-disruptive refresh handling in `src/routes/_authenticated/chat.tsx`
- [x] T027 [US3] Verify desktop and mobile scrolling behavior using `specs/006-chat-whatsapp-ux/quickstart.md`

**Checkpoint**: User Stories 1, 2, and 3 are functional across desktop and mobile.

---

## Phase 6: User Story 4 - Melhorar usabilidade operacional do atendimento (Priority: P3)

**Goal**: Make customer and order actions contextual and easy to use without cluttering the main chat experience.

**Independent Test**: Open linked and unlinked conversations and verify that the correct customer/order actions appear in the right context on desktop and mobile.

### Implementation for User Story 4

- [x] T028 [US4] Move save customer, link customer, open customer, and create order actions into the active chat header action area in `src/components/WhatsappChatHeader.tsx`
- [x] T029 [US4] Wire `WhatsappChatHeader` actions to existing dialogs and routes in `src/routes/_authenticated/chat.tsx`
- [x] T030 [US4] Keep sync feedback visible but visually secondary with loading, success, no-new-messages, and failure states in `src/routes/_authenticated/chat.tsx`
- [x] T031 [US4] Verify ADMIN-only WhatsApp connection controls remain unavailable for Colaborador in `src/components/WhatsappConnectionPanel.tsx`
- [x] T032 [US4] Verify linked and unlinked customer workflows from chat using `src/components/WhatsappCustomerDialog.tsx` and `src/components/WhatsappCustomerLinker.tsx`

**Checkpoint**: All user stories are independently functional.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final visual polish, verification, and regression checks across the module.

- [x] T033 [P] Polish spacing, colors, responsive constraints, and text truncation for the chat workspace in `src/routes/_authenticated/chat.tsx`
- [x] T034 [P] Polish icon usage, button labels, hover states, and touch targets across `src/components/WhatsappConversationList.tsx`, `src/components/WhatsappChatHeader.tsx`, and `src/components/WhatsappMessageComposer.tsx`
- [x] T035 Run `npm run typecheck` from repository root
- [x] T036 Run `npm run build` from repository root
- [x] T037 Verify `/chat` visually in desktop viewport using `specs/006-chat-whatsapp-ux/quickstart.md`
- [x] T038 Verify `/chat` visually in mobile viewport using `specs/006-chat-whatsapp-ux/quickstart.md`
- [x] T039 Verify chat regressions for synchronization, sending-disabled state, opening customer, creating order, and no production/stock behavior changes using `specs/006-chat-whatsapp-ux/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - blocks all user stories
- **US1 and US2 (P1)**: Depend on Foundational completion; recommended order is US1 then US2 because the shared identity/avatar work supports the header
- **US3 (P2)**: Depends on US1 and US2 layout components being available
- **US4 (P3)**: Depends on US2 active header being available
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - MVP conversation list
- **User Story 2 (P1)**: Can start after Foundational, but integrates best after US1 identity helpers
- **User Story 3 (P2)**: Requires stable list/thread/header structure from US1 and US2
- **User Story 4 (P3)**: Requires `WhatsappChatHeader` from US2

### Parallel Opportunities

- T002, T003, and T004 can run in parallel during setup
- T006 and T007 can run in parallel after T005 is defined
- T016 can run in parallel with US1 list refinements after foundational tasks
- T033 and T034 can run in parallel during polish
- Desktop and mobile verification can be split after implementation

---

## Parallel Example: User Story 1

```bash
Task: "Rebuild conversation row layout with avatar, primary name, secondary phone label, preview, time, unread count, and selected state in src/components/WhatsappConversationList.tsx"
Task: "Add visual fallback for missing contact photo and failed avatar loading in src/components/WhatsappContactAvatar.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "Create active chat header component with avatar, name, phone, customer state, and contextual actions in src/components/WhatsappChatHeader.tsx"
Task: "Improve image, audio, document, missing-media, and failed-message presentation in src/components/WhatsappMessageThread.tsx"
```

---

## Implementation Strategy

### MVP First

1. Complete Phase 1 and Phase 2.
2. Complete User Story 1 so the conversation list becomes usable and recognizable.
3. Validate User Story 1 independently with existing conversations.
4. Add User Story 2 to improve the actual conversation experience.

### Incremental Delivery

1. US1: Better list and identity.
2. US2: Better active chat and message bubbles.
3. US3: Independent scrolling and mobile navigation.
4. US4: Contextual CRM actions and sync usability.
5. Polish and quickstart validation.

### Notes

- Preserve existing WhatsApp synchronization, send, customer link, and order creation behavior.
- Do not change production kanban or stock behavior in this feature.
- Avoid adding persistent fields unless profile picture/name data cannot be represented with current `conversations` data.
- Each task should keep the UI responsive and avoid nested card-heavy layouts inside the chat workspace.


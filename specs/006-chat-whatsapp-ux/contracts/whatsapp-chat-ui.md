# UI Contract: WhatsApp Chat Experience

## Route

`/chat`

## Audience

- ADMIN
- Colaborador

## Access Contract

- Authenticated users can view conversations and messages.
- ADMIN and Colaborador can select conversations, synchronize messages, send messages when the WhatsApp session allows, save/vinculate contacts as customers, open linked customers, and create orders through existing rules.
- ADMIN-only controls for connecting, reconnecting or disconnecting WhatsApp must not be exposed as available actions to Colaborador users.

## Layout Contract

### Desktop

- The page presents a persistent conversation list and an active conversation area.
- The conversation list scrolls independently.
- The active message history scrolls independently.
- The active conversation header and message composer remain stable while the message history scrolls.
- The WhatsApp session/sync controls are visible but visually secondary to the conversation workflow.

### Mobile

- The user can move between conversation list and active conversation without horizontal scrolling.
- The active conversation has a clear back action to return to the list.
- Touch targets for conversation selection, chat actions, attachment, send, and customer actions remain comfortable.
- Header, message history, and composer do not overlap.

## Conversation List Contract

Each conversation item must expose:

- Avatar or fallback avatar
- Primary name using identity priority
- Phone or secondary label when helpful
- Latest message preview
- Latest message type indicator when preview alone is ambiguous
- Latest message time
- Unread count or unread visual marker
- Selected visual state
- Discreet state when contact is not linked to a customer

Identity priority:

1. Linked customer name
2. Saved/received WhatsApp contact name
3. Conversation display name
4. Formatted phone number

## Active Conversation Contract

The active conversation area must expose:

- Header with avatar/fallback, primary name, phone and customer link state
- Contextual actions:
  - Unknown contact: save as customer, link to existing customer
  - Linked contact: open customer, create order
- Message history with directional bubbles
- Composer for text and attachments
- Disabled/connected state messaging for send actions

## Message Bubble Contract

Each message must show:

- Direction through alignment and color
- Body text with preserved line breaks
- Timestamp
- Status for outbound messages when available
- Failure reason for failed outbound messages
- Attachment representation for image, audio and document messages

Attachment expectations:

- Images are visible without exceeding the readable thread width.
- Audio is playable when a source is available.
- Documents show file name/type and link or unavailable state.
- Missing media URLs produce a readable placeholder, not a broken layout.

## Synchronization Contract

- The sync action remains available from the chat module without requiring the user to leave the conversation workflow.
- While syncing, the action shows a loading state.
- On success, the user sees whether messages were imported or there were no new messages.
- On failure, the user receives a concise actionable error.
- Background updates should not forcibly move the user away from content they are reading.

## Empty and Error States

- No conversations: show a calm empty state with next action to connect or synchronize.
- No active conversation: show a prompt to select a conversation.
- No messages in selected conversation: show a lightweight empty thread state.
- Missing avatar/photo: show fallback avatar.
- Disconnected WhatsApp: allow reading existing conversations and synchronization attempts when supported; disable sending with clear message.

## Non-Goals

- This contract does not define changes to order status, production kanban or stock accounting.
- This contract does not require a new WhatsApp provider.
- This contract does not require automatic customer creation from unknown WhatsApp contacts.

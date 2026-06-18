# Contract: Chat WhatsApp QR and Customer Linking

This contract describes the expected app behavior and server boundaries for the WhatsApp QR integration.

## Session Status

The Chat WhatsApp module MUST show a connection panel with:
- Current state: disconnected, waiting for QR scan, connected, reconnecting or failed.
- Last update time when available.
- ADMIN actions for connect/reconnect/disconnect.
- Clear guidance when a Colaborador cannot perform session actions.

Server behavior:
- Session state checks happen server-side against the provider and local session record.
- Provider credentials never reach the browser.
- Failed provider calls return user-safe messages.

## QR Code Connection

When ADMIN starts connection:
- A QR connection attempt is created.
- A QR payload or image-ready code is returned to the authenticated UI.
- Previous pending attempts for the same company session are expired or cancelled.
- UI shows expiry/refresh state and prevents stale QR confusion.

When the provider reports connection:
- Session state becomes connected.
- QR attempt becomes scanned/completed.
- Chat list becomes available without requiring the user to manually leave the page.

When QR expires or fails:
- Session state becomes failed or disconnected according to provider state.
- UI offers a new QR generation action.

## Conversation List

Conversation list MUST show:
- Customer name when linked, otherwise WhatsApp display name or phone.
- Phone number.
- Latest message preview.
- Latest activity time.
- Unread indicator when available.
- Visual state for conversations not yet linked to a customer.

Selection behavior:
- Selecting a conversation opens its message history.
- A `?phone=` search parameter may still open/create context for a customer phone, preserving existing customer-to-chat workflow.

## Message History and Sending

Message history MUST:
- Show inbound and outbound direction distinctly.
- Preserve chronological order.
- Show message time.
- Show outbound status: pending, sent or failed.
- Show text, image, audio and document messages with a usable preview or attachment access.

Sending behavior:
- User submits text, image, audio or document from an open conversation.
- App creates a local outbound pending message.
- Server function sends through the WhatsApp provider.
- On success, message status becomes sent and stores provider identifier when available.
- On failure, message status becomes failed and shows a user-safe failure reason.
- Media sends store attachment metadata and never expose provider credentials in the browser.

Webhook behavior:
- Public webhook accepts provider message events.
- It requires a valid shared secret or token before accepting events.
- It validates payload shape and ignores unsupported or empty events.
- It normalizes phone/JID.
- It deduplicates by provider external id when available.
- It creates or updates conversation records.
- It creates inbound messages with `received` status and attachment metadata for image, audio and document messages.
- It does not automatically create customer records; unknown phones create or update conversation context only until a user manually creates or links a customer from chat.

## Customer Link and Simplified Creation

For an unlinked conversation, UI MUST provide:
- "Salvar como cliente" action.
- "Vincular cliente existente" action when matches or search results exist.

Simplified creation requires:
- WhatsApp phone.
- Editable customer name.
- Optional fields may be shown only if they do not make the flow heavy.

Duplicate prevention:
- Before creating, search existing customers by normalized phone.
- If a match exists, block duplicate creation and offer linking.

For a linked conversation, UI MUST provide:
- Customer identity in the chat header.
- Action to open customer detail/aba.
- Existing "Criar pedido" action may remain available when a customer is linked.

## Permissions

ADMIN:
- Connect, reconnect, disconnect WhatsApp session.
- View all conversations and send text, image, audio and document messages.
- Link/create customers.
- Open customer detail.

Colaborador:
- View all conversations and send text, image, audio and document messages.
- Open customer detail when authorized.
- Link/create customers from chat.
- Cannot connect, reconnect or disconnect the company WhatsApp session.

## Non-Goals

- No production or stock behavior changes.
- No multi-number routing in v1.
- No reactions, stickers, polls, location, contacts or WhatsApp template management in v1.
- No provider credentials in client code.

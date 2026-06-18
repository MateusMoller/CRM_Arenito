# Data Model: Integracao WhatsApp por QR Code

## whatsapp_sessions

Represents the company WhatsApp connection visible in the Chat WhatsApp module.

Fields:
- `id`: UUID primary key.
- `instance_name`: configured provider instance name, unique for this app.
- `status`: `disconnected`, `qr_pending`, `connected`, `reconnecting`, `failed`.
- `provider`: provider label, initially `evolution_api`.
- `phone`: connected company WhatsApp number, nullable until known.
- `last_qr_at`: timestamp of latest QR generation attempt.
- `connected_at`: timestamp when connection became active.
- `disconnected_at`: timestamp when connection became inactive.
- `last_error`: latest user-safe error message, nullable.
- `updated_by`: profile id of last user action, nullable.
- `created_at`, `updated_at`: timestamps.

Validation:
- Only one active row is expected for v1.
- ADMIN-only updates for connect, reconnect and disconnect actions.
- Provider credentials are not stored here.

State transitions:
- `disconnected` -> `qr_pending` when ADMIN starts QR connection.
- `qr_pending` -> `connected` when provider reports active connection.
- `qr_pending` -> `failed` when QR expires or provider rejects the attempt.
- `connected` -> `reconnecting` when provider is temporarily unavailable.
- `connected`/`reconnecting` -> `disconnected` when ADMIN disconnects or provider session is closed.

## whatsapp_qr_attempts

Audit and UI state for QR Code generation attempts.

Fields:
- `id`: UUID primary key.
- `session_id`: references `whatsapp_sessions`.
- `status`: `pending`, `scanned`, `expired`, `cancelled`, `failed`.
- `qr_payload`: QR payload or provider code needed to render QR, nullable after expiry if cleanup is required.
- `pairing_code`: optional provider pairing code.
- `expires_at`: timestamp used by UI to refresh/expire QR.
- `attempt_count`: provider attempt count when available.
- `created_by`: ADMIN profile id.
- `created_at`, `updated_at`: timestamps.

Validation:
- A new pending attempt cancels or expires previous pending attempts for the same session.
- QR payload must not be available to unauthenticated users.

## conversations

Existing table representing a WhatsApp conversation.

Current fields:
- `id`, `phone`, `customer_id`, `last_message_at`, `created_at`.

Planned additions:
- `display_name`: latest WhatsApp contact display name/push name, nullable.
- `normalized_phone`: normalized phone used for duplicate matching, indexed.
- `unread_count`: count of inbound messages not marked read for the current CRM context.
- `last_message_preview`: cached preview for conversation list.
- `last_message_type`: `text`, `image`, `audio`, or `document`, used for list preview.
- `provider_chat_id`: external chat/JID identifier, nullable.
- `linked_at`: timestamp when linked to a customer, nullable.

Relationships:
- Optional `customer_id` references `customers`.
- Has many `messages`.

Validation:
- `normalized_phone` should be unique enough to prevent duplicate active conversations for the same WhatsApp phone.
- Linking to customer requires matching or confirmed user selection.
- Unknown inbound phones create conversations only; they must not create customers automatically.

## messages

Existing table representing individual chat messages.

Current fields:
- `id`, `conversation_id`, `direction`, `body`, `external_id`, `created_at`.

Planned additions:
- `message_type`: `text`, `image`, `audio`, or `document`.
- `status`: `received`, `pending`, `sent`, `failed`.
- `provider_payload`: sanitized provider metadata, nullable.
- `sent_by`: profile id for outbound user, nullable.
- `delivered_at`: timestamp provider confirms send/delivery, nullable.
- `failed_at`: timestamp send failed, nullable.
- `failure_reason`: user-safe failure message, nullable.

Relationships:
- Belongs to `conversations`.

Validation:
- `direction` must be `in` or `out`.
- Inbound messages should use `status=received`.
- Outbound messages start as `pending` and become `sent` or `failed`.
- `external_id` should be unique per provider message when present to avoid duplicates.
- Non-text messages should have a linked attachment row.

## message_attachments

Represents media content associated with a WhatsApp message.

Fields:
- `id`: UUID primary key.
- `message_id`: references `messages`.
- `media_type`: `image`, `audio`, or `document`.
- `file_name`: provider or user-facing file name, nullable for images/audio.
- `mime_type`: MIME type when available.
- `size_bytes`: attachment size when available.
- `provider_media_id`: provider media identifier when available.
- `storage_path`: local/private storage reference when media is downloaded or proxied.
- `external_url`: provider-access URL when safe to store server-side, nullable.
- `caption`: optional caption text.
- `created_at`: timestamp.

Relationships:
- Belongs to `messages`.

Validation:
- Attachment rows are required for image, audio and document messages.
- Browser-accessible URLs must not expose provider secrets.
- Audio, image and document previews should degrade to a downloadable/openable attachment when inline preview is unavailable.

## customers

Existing customer table.

Current relevant fields:
- `id`, `name`, `phone`, `email`, address fields, freight fields, `notes`, timestamps.

Planned behavior:
- Simplified creation from chat requires `phone` and `name`.
- Name may default to WhatsApp display name or phone when display name is absent.
- Existing detail screen remains source for completing address, freight and notes.

Validation:
- Before creating from chat, search by normalized WhatsApp phone.
- If a customer exists, offer link instead of creating duplicate.

## profiles

Existing authenticated user profile table.

Relevant fields:
- `id`, `role`.

Rules:
- `ADMIN` can connect, reconnect and disconnect WhatsApp session.
- `ADMIN` and `Colaborador` can view all conversations and send chat messages if authenticated.
- `ADMIN` and `Colaborador` can create/link customers from chat.

## whatsapp_webhook_validation

Represents the validation rule for public WhatsApp webhook events.

Fields:
- `shared_secret`: configured server-side only through environment or protected secret storage.
- `validation_header`: expected provider header or token location.

Validation:
- Events without a valid shared secret/token are rejected before any conversation, message, attachment or customer write.
- The secret is not stored in client-readable tables.

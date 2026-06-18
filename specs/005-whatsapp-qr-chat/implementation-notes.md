# Implementation Notes: Integracao WhatsApp por QR Code

## Progress

- Setup started from `tasks.md` on 2026-06-17.
- Schema, provider wrapper, secure webhook, chat UI, customer linking, and customer-detail navigation were implemented on 2026-06-17.
- `npm run typecheck`, `npm run lint`, and `npm run build` pass locally. Lint still reports only pre-existing Fast Refresh warnings in shared UI components.

## Provider Behavior

- Evolution API remains the provider boundary for QR connection, session state, sending, and webhook events.
- Provider credentials must stay server-side.
- The app expects `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, and `EVOLUTION_INSTANCE` to exist only in the server environment.
- ADMIN users can generate QR attempts and disconnect sessions. Colaborador users can view conversations but cannot manage the WhatsApp session.

## Webhook Security

- `WHATSAPP_WEBHOOK_SECRET` is required for public webhook validation.
- Requests without a valid secret must be rejected before any data mutation.
- The webhook accepts the shared secret through supported provider header/query patterns and returns 401 before JSON parsing or persistence when the secret is missing or invalid.
- Inbound webhook events create/update conversations and messages only. Unknown phones are not automatically created as customers.

## Media Support

- First version supports text, image, audio, and document message metadata.
- Provider media URLs or credentials must not be exposed to the browser.
- Outbound media stores attachment metadata with the local pending message before provider send. Provider failures mark the message as failed.
- Inbound media persists attachment metadata when present in the provider payload.

## Manual Verification

- QR verification requires a configured Evolution API instance and the Arenitos Moller WhatsApp device.
- Live QR scan, live outbound provider delivery, and valid provider webhook delivery were not executed in this implementation pass because they require the configured WhatsApp device/provider environment.

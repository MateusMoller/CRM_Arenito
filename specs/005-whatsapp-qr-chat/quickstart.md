# Quickstart: Integracao WhatsApp por QR Code

## Prerequisites

1. Supabase connected locally and in target environment.
2. Authenticated ADMIN user available.
3. Evolution API instance/server available for the company WhatsApp number.
4. Server-side environment variables configured:
   - `EVOLUTION_API_URL`
   - `EVOLUTION_API_KEY`
   - `EVOLUTION_INSTANCE`
   - `WHATSAPP_WEBHOOK_SECRET`
   - `SUPABASE_SERVICE_ROLE_KEY` for webhook/server-admin operations

## Planning Validation

1. Confirm current branch:
   ```powershell
   git branch --show-current
   ```
   Expected: `005-whatsapp-qr-chat`

2. Run static checks before implementation starts from this plan:
   ```powershell
   npm run typecheck
   npm run lint
   npm run build
   ```

## Functional Smoke Flow

1. Start the app:
   ```powershell
   npm run dev
   ```

2. Log in as ADMIN and open `/chat`.

3. With no active WhatsApp session, confirm the page shows disconnected state and a QR connection action.

4. Start the QR connection flow.

5. Scan the QR Code with the company WhatsApp device.

6. Confirm the session state changes to connected and conversations become available.

7. Open a conversation and confirm:
   - customer name is shown when linked;
   - phone is shown when unlinked;
   - messages are chronological;
   - inbound and outbound messages are visually distinct.

8. Send a text message, an image, an audio file, and a document.

9. Confirm each message first appears locally and then updates to sent or failed with a clear status and usable preview or attachment access.

10. Trigger or simulate the Evolution webhook without the configured shared secret.

11. Confirm the request is rejected and no conversation, message, attachment, or customer record is created or updated.

12. Trigger or simulate the Evolution webhook with the configured shared secret for inbound text, image, audio, and document messages.

13. Confirm inbound messages appear in the correct conversation, attachments are visible, and repeated webhook delivery with the same provider id is not duplicated.

14. Confirm the webhook does not automatically create a customer for an unknown phone.

15. Open an unlinked conversation.

16. Use "Salvar como cliente", confirm the phone is prefilled, edit/confirm the name, and save as either ADMIN or Colaborador.

17. Confirm duplicate phone attempts offer linking instead of creating a second customer.

18. From a linked conversation, use the customer action and confirm the app opens the correct `/customers/$id` detail.

19. Log in as Colaborador and confirm:
   - chat can be viewed and messages can be sent if allowed;
   - all conversations are visible;
   - customer create/link actions are available from chat;
   - WhatsApp connect/reconnect/disconnect actions are not available or are blocked;

20. Verify production, orders, inventory and catalog screens still behave unchanged.

## Database Verification

After applying migrations, verify:
- session table has RLS enabled;
- QR attempts table has RLS enabled;
- conversations and messages still have authenticated access policies;
- attachments have authenticated access policies and do not expose secrets;
- provider credentials are not stored in public client-readable rows;
- outbound failed messages keep failure context;
- inbound messages store provider external ids when available.
- webhook requests without valid secret/token cannot mutate data.

## Deployment Notes

- Vercel environment variables must include Evolution API, `WHATSAPP_WEBHOOK_SECRET`, and Supabase server-side secrets.
- QR/session operations must run through server-side functions or routes.
- Public webhook URL must be configured in Evolution API after deployment.
- Do not expose `EVOLUTION_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` to the browser.

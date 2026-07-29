import { createFileRoute } from "@tanstack/react-router";
import { getSupabaseAuthContextFromRequest } from "@/integrations/supabase/auth-middleware";
import { sendWhatsappMessageForUser, whatsappSendSchema } from "@/lib/whatsapp-send-service";

function json(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export const Route = createFileRoute("/api/whatsapp/send")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json(400, { error: "JSON invalido." });
        }

        try {
          const auth = await getSupabaseAuthContextFromRequest(request);
          const data = whatsappSendSchema.parse(body);
          const result = await sendWhatsappMessageForUser({
            db: auth.supabase,
            userId: auth.userId,
            data,
          });
          return json(200, result);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Nao foi possivel enviar.";
          const status = message.startsWith("Unauthorized") ? 401 : 400;
          return json(status, { error: message });
        }
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";
import { getSupabaseAuthContextFromRequest } from "@/integrations/supabase/auth-middleware";
import { getWhatsappSessionForUser } from "@/lib/whatsapp-session";

function json(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export const Route = createFileRoute("/api/whatsapp/session")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const auth = await getSupabaseAuthContextFromRequest(request);
          return json(200, await getWhatsappSessionForUser(auth.supabase, auth.userId));
        } catch (error) {
          const message = error instanceof Error ? error.message : "Nao foi possivel consultar.";
          const status = message.startsWith("Unauthorized") ? 401 : 400;
          return json(status, { error: message });
        }
      },
    },
  },
});

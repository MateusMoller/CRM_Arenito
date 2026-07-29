import { createFileRoute } from "@tanstack/react-router";
import { getSupabaseAuthContextFromRequest } from "@/integrations/supabase/auth-middleware";
import { purgeIgnoredWhatsappConversationsForUser } from "@/lib/whatsapp.functions";

function json(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export const Route = createFileRoute("/api/whatsapp/purge-ignored")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const auth = await getSupabaseAuthContextFromRequest(request);
          return json(200, await purgeIgnoredWhatsappConversationsForUser(auth.supabase));
        } catch (error) {
          const message = error instanceof Error ? error.message : "Nao foi possivel limpar.";
          const status = message.startsWith("Unauthorized") ? 401 : 400;
          return json(status, { error: message });
        }
      },
    },
  },
});

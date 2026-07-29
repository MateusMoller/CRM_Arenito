import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getSupabaseAuthContextFromRequest } from "@/integrations/supabase/auth-middleware";
import { syncWhatsappHistoryForUser } from "@/lib/whatsapp.functions";

const schema = z.object({
  limit: z.number().int().min(1).max(500).default(100),
});

function json(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export const Route = createFileRoute("/api/whatsapp/sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const auth = await getSupabaseAuthContextFromRequest(request);
          const body = schema.parse(await request.json().catch(() => ({})));
          return json(200, await syncWhatsappHistoryForUser(auth.supabase, body.limit));
        } catch (error) {
          const message = error instanceof Error ? error.message : "Nao foi possivel sincronizar.";
          const status = message.startsWith("Unauthorized") ? 401 : 400;
          return json(status, { error: message });
        }
      },
    },
  },
});

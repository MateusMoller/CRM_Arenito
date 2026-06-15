import { createFileRoute } from "@tanstack/react-router";

// Evolution API webhook: receives incoming WhatsApp messages.
// Configure in Evolution: POST events `messages.upsert` to /api/public/webhooks/whatsapp
export const Route = createFileRoute("/api/public/webhooks/whatsapp")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return new Response("bad json", { status: 400 });
        }

        // Evolution API payload shape (messages.upsert)
        // { event, instance, data: { key: { remoteJid, fromMe, id }, message: { conversation?, extendedTextMessage?{ text } }, pushName } }
        const p = payload as {
          event?: string;
          data?: {
            key?: { remoteJid?: string; fromMe?: boolean; id?: string };
            message?: { conversation?: string; extendedTextMessage?: { text?: string } };
            pushName?: string;
          };
        };

        const remoteJid = p.data?.key?.remoteJid ?? "";
        const fromMe = p.data?.key?.fromMe ?? false;
        const extId = p.data?.key?.id ?? null;
        const text =
          p.data?.message?.conversation ?? p.data?.message?.extendedTextMessage?.text ?? "";
        const pushName = p.data?.pushName;

        if (!remoteJid || !text || fromMe) return new Response("ignored");

        const phone = remoteJid.split("@")[0];

        // Find or create customer by phone
        let customerId: string | null = null;
        const { data: existingCust } = await supabaseAdmin
          .from("customers")
          .select("id")
          .eq("phone", phone)
          .maybeSingle();
        if (existingCust) customerId = existingCust.id;
        else {
          const { data: created } = await supabaseAdmin
            .from("customers")
            .insert({ name: pushName ?? phone, phone })
            .select("id")
            .single();
          if (created) customerId = created.id;
        }

        // Find or create conversation
        const { data: existing } = await supabaseAdmin
          .from("conversations")
          .select("id")
          .eq("phone", phone)
          .maybeSingle();
        let convId = existing?.id;
        if (!convId) {
          const { data: created } = await supabaseAdmin
            .from("conversations")
            .insert({ phone, customer_id: customerId })
            .select("id")
            .single();
          convId = created?.id;
        } else if (customerId) {
          await supabaseAdmin
            .from("conversations")
            .update({ customer_id: customerId })
            .eq("id", convId);
        }

        if (convId) {
          await supabaseAdmin.from("messages").insert({
            conversation_id: convId,
            direction: "in",
            body: text,
            external_id: extId,
          });
          await supabaseAdmin
            .from("conversations")
            .update({ last_message_at: new Date().toISOString() })
            .eq("id", convId);
        }

        return new Response("ok");
      },
    },
  },
});

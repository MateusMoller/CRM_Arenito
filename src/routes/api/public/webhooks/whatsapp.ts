import { createFileRoute } from "@tanstack/react-router";
import {
  findOrCreateConversation,
  createMessageWithAttachment,
  purgeWhatsappConversation,
} from "@/lib/whatsapp-conversations";
import { extractPhoneFromJid } from "@/lib/whatsapp-format";
import { getWhatsappRecordPhones, shouldIgnoreWhatsappRecord } from "@/lib/whatsapp-privacy-filter";

type EvolutionWebhookPayload = {
  event?: string;
  instance?: string;
  data?: {
    key?: { remoteJid?: string; fromMe?: boolean; id?: string };
    message?: {
      conversation?: string;
      extendedTextMessage?: { text?: string };
      imageMessage?: {
        caption?: string;
        mimetype?: string;
        fileLength?: number | string;
        mediaKey?: string;
        url?: string;
      };
      audioMessage?: {
        mimetype?: string;
        fileLength?: number | string;
        mediaKey?: string;
        url?: string;
      };
      documentMessage?: {
        title?: string;
        fileName?: string;
        caption?: string;
        mimetype?: string;
        fileLength?: number | string;
        mediaKey?: string;
        url?: string;
      };
    };
    pushName?: string;
    profileName?: string;
    profilePictureUrl?: string;
    profilePicUrl?: string;
    picture?: string;
    avatar?: string;
  };
};

function hasValidWebhookSecret(request: Request) {
  const expected = process.env.WHATSAPP_WEBHOOK_SECRET;
  if (!expected) {
    console.error("[WhatsApp webhook] Missing WHATSAPP_WEBHOOK_SECRET");
    return false;
  }

  const url = new URL(request.url);
  const token =
    request.headers.get("x-whatsapp-webhook-secret") ??
    request.headers.get("x-webhook-secret") ??
    request.headers.get("x-evolution-webhook-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    url.searchParams.get("secret");

  return token === expected;
}

function getInboundMessage(payload: EvolutionWebhookPayload) {
  const message = payload.data?.message;
  if (!message) return null;

  const text = message.conversation ?? message.extendedTextMessage?.text;
  if (text) {
    return { messageType: "text" as const, body: text, attachment: null };
  }

  if (message.imageMessage) {
    return {
      messageType: "image" as const,
      body: message.imageMessage.caption ?? "",
      attachment: {
        mediaType: "image" as const,
        mimeType: message.imageMessage.mimetype ?? null,
        sizeBytes: Number(message.imageMessage.fileLength || 0) || null,
        providerMediaId: message.imageMessage.mediaKey ?? null,
        externalUrl: message.imageMessage.url ?? null,
        caption: message.imageMessage.caption ?? null,
      },
    };
  }

  if (message.audioMessage) {
    return {
      messageType: "audio" as const,
      body: "",
      attachment: {
        mediaType: "audio" as const,
        mimeType: message.audioMessage.mimetype ?? null,
        sizeBytes: Number(message.audioMessage.fileLength || 0) || null,
        providerMediaId: message.audioMessage.mediaKey ?? null,
        externalUrl: message.audioMessage.url ?? null,
      },
    };
  }

  if (message.documentMessage) {
    return {
      messageType: "document" as const,
      body: message.documentMessage.caption ?? message.documentMessage.title ?? "",
      attachment: {
        mediaType: "document" as const,
        fileName: message.documentMessage.fileName ?? message.documentMessage.title ?? null,
        mimeType: message.documentMessage.mimetype ?? null,
        sizeBytes: Number(message.documentMessage.fileLength || 0) || null,
        providerMediaId: message.documentMessage.mediaKey ?? null,
        externalUrl: message.documentMessage.url ?? null,
        caption: message.documentMessage.caption ?? null,
      },
    };
  }

  return null;
}

function hasServiceRoleKey() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

// WhatsApp provider webhook: receives incoming WhatsApp messages.
// Configure the provider to send a shared secret in x-whatsapp-webhook-secret.
export const Route = createFileRoute("/api/public/webhooks/whatsapp")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!hasValidWebhookSecret(request)) {
          return new Response("unauthorized", { status: 401 });
        }

        let payload: EvolutionWebhookPayload;
        try {
          payload = (await request.json()) as EvolutionWebhookPayload;
        } catch {
          return new Response("bad json", { status: 400 });
        }

        const remoteJid = payload.data?.key?.remoteJid ?? "";
        const fromMe = payload.data?.key?.fromMe ?? false;
        const externalId = payload.data?.key?.id ?? null;
        const inbound = getInboundMessage(payload);

        if (shouldIgnoreWhatsappRecord(payload.data) || shouldIgnoreWhatsappRecord(payload)) {
          if (hasServiceRoleKey()) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            await purgeWhatsappConversation({
              phone: extractPhoneFromJid(remoteJid),
              providerChatId: remoteJid,
              db: supabaseAdmin,
            });
            for (const phone of getWhatsappRecordPhones(payload.data)) {
              await purgeWhatsappConversation({ phone, db: supabaseAdmin });
            }
          }
          return new Response("ignored");
        }
        if (!remoteJid || fromMe || !inbound) return new Response("ignored");
        if (!hasServiceRoleKey()) {
          console.warn(
            "[WhatsApp webhook] SUPABASE_SERVICE_ROLE_KEY ausente; mensagem recebida sera importada pela sincronizacao autenticada do chat.",
          );
          return new Response("service role not configured", { status: 202 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        if (externalId) {
          const { data: existing } = await supabaseAdmin
            .from("messages")
            .select("id")
            .eq("external_id", externalId)
            .maybeSingle();
          if (existing) return new Response("duplicate");
        }

        const phone = extractPhoneFromJid(remoteJid);
        if (!phone) return new Response("ignored");

        const conversation = await findOrCreateConversation({
          phone,
          displayName: payload.data?.pushName ?? null,
          profileName: payload.data?.profileName ?? null,
          profilePictureUrl:
            payload.data?.profilePictureUrl ??
            payload.data?.profilePicUrl ??
            payload.data?.picture ??
            payload.data?.avatar ??
            null,
          providerChatId: remoteJid,
        });

        await createMessageWithAttachment({
          conversationId: conversation.id,
          direction: "in",
          body: inbound.body,
          messageType: inbound.messageType,
          status: "received",
          externalId,
          providerPayload: payload,
          attachment: inbound.attachment,
        });

        return new Response("ok");
      },
    },
  },
});

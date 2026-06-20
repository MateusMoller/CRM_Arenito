import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  fetchEvolutionMessages,
  sendEvolutionMedia,
  sendEvolutionText,
  type EvolutionHistoryMessage,
} from "@/lib/evolution-api";
import {
  createMessageWithAttachment,
  findOrCreateConversation,
  updateMessageStatus,
} from "@/lib/whatsapp-conversations";
import { extractPhoneFromJid, normalizeWhatsappPhone } from "@/lib/whatsapp-format";
import { whatsappAttachmentInputSchema } from "@/lib/whatsapp-media";

const sendSchema = z.object({
  conversationId: z.string().uuid(),
  phone: z.string().min(5),
  body: z.string().trim().optional().default(""),
  messageType: z.enum(["text", "image", "audio", "document"]).default("text"),
  attachment: whatsappAttachmentInputSchema.optional().nullable(),
});

type WhatsappDbClient = NonNullable<Parameters<typeof createMessageWithAttachment>[0]["db"]>;

function getProviderMessageId(result: { key?: { id?: string }; id?: string } | null | undefined) {
  return result?.key?.id ?? result?.id ?? null;
}

function getHistoryMessageContent(record: EvolutionHistoryMessage) {
  const message = record.message;
  const text = message?.conversation ?? message?.extendedTextMessage?.text;
  if (text) {
    return { messageType: "text" as const, body: text, attachment: null };
  }

  if (message?.imageMessage) {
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

  if (message?.audioMessage) {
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

  if (message?.documentMessage) {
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

function getHistoryMessageDate(record: EvolutionHistoryMessage) {
  if (!record.messageTimestamp) return null;
  return new Date(record.messageTimestamp * 1000).toISOString();
}

function getHistoryProfilePicture(record: EvolutionHistoryMessage) {
  return (
    record.profilePictureUrl ??
    record.profilePicUrl ??
    record.picture ??
    (record as { avatar?: string | null }).avatar ??
    null
  );
}

export const sendWhatsappMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => sendSchema.parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as WhatsappDbClient;
    if (data.messageType === "text" && !data.body.trim()) {
      throw new Error("Informe a mensagem.");
    }
    if (
      data.messageType !== "text" &&
      !data.attachment?.externalUrl &&
      !data.attachment?.storagePath
    ) {
      throw new Error("Informe o anexo da mensagem.");
    }

    const pending = await createMessageWithAttachment({
      conversationId: data.conversationId,
      direction: "out",
      body: data.body,
      messageType: data.messageType,
      status: "pending",
      sentBy: context.userId,
      attachment: data.attachment ?? null,
      db,
    });

    try {
      const phone = normalizeWhatsappPhone(data.phone);
      const result =
        data.messageType === "text"
          ? await sendEvolutionText({ phone, body: data.body.trim() })
          : await sendEvolutionMedia({
              phone,
              mediaType: data.messageType,
              mediaUrl: data.attachment?.externalUrl || data.attachment?.storagePath || "",
              caption: data.attachment?.caption || data.body || null,
              fileName: data.attachment?.fileName || null,
            });

      const message = await updateMessageStatus({
        messageId: pending.message.id,
        status: "sent",
        externalId: getProviderMessageId(result),
        db,
      });
      return { message, attachment: pending.attachment };
    } catch (error) {
      const failureReason =
        error instanceof Error ? error.message : "Nao foi possivel enviar via WhatsApp.";
      const message = await updateMessageStatus({
        messageId: pending.message.id,
        status: "failed",
        failureReason,
        db,
      });
      throw new Error(failureReason, { cause: { message, attachment: pending.attachment } });
    }
  });

export const syncWhatsappHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        limit: z.number().int().min(1).max(500).default(100),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    const db = context.supabase as WhatsappDbClient;
    const result = await fetchEvolutionMessages(data.limit);
    const records = result.messages?.records ?? [];
    let imported = 0;
    let ignored = 0;

    for (const record of records.slice().reverse()) {
      const externalId = record.key?.id ?? record.id ?? null;
      if (!externalId) {
        ignored++;
        continue;
      }

      const { data: existing } = await db
        .from("messages")
        .select("id")
        .eq("external_id", externalId)
        .maybeSingle();
      if (existing) {
        ignored++;
        continue;
      }

      const remoteJid = record.key?.remoteJidAlt ?? record.key?.remoteJid ?? "";
      const phone = extractPhoneFromJid(remoteJid);
      const content = getHistoryMessageContent(record);
      if (!phone || !content) {
        ignored++;
        continue;
      }

      const conversation = await findOrCreateConversation({
        phone,
        displayName: record.key?.fromMe ? null : (record.pushName ?? null),
        profileName: record.key?.fromMe ? null : (record.profileName ?? null),
        profilePictureUrl: getHistoryProfilePicture(record),
        providerChatId: remoteJid,
        db,
      });

      await createMessageWithAttachment({
        conversationId: conversation.id,
        direction: record.key?.fromMe ? "out" : "in",
        body: content.body,
        messageType: content.messageType,
        status: record.key?.fromMe ? "sent" : "received",
        externalId,
        providerPayload: record,
        attachment: content.attachment,
        createdAt: getHistoryMessageDate(record),
        db,
      });
      imported++;
    }

    return {
      imported,
      ignored,
      totalAvailable: result.messages?.total ?? records.length,
    };
  });

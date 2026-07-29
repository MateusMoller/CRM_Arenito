import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  fetchEvolutionMessages,
  type EvolutionHistoryMessage,
} from "@/lib/evolution-api";
import {
  createMessageWithAttachment,
  findOrCreateConversation,
  purgeWhatsappConversation,
} from "@/lib/whatsapp-conversations";
import { extractPhoneFromJid } from "@/lib/whatsapp-format";
import {
  getIgnoredWhatsappPhones,
  getWhatsappRecordPhones,
  shouldIgnoreWhatsappRecord,
} from "@/lib/whatsapp-privacy-filter";
import { sendWhatsappMessageForUser, whatsappSendSchema } from "@/lib/whatsapp-send-service";

type WhatsappDbClient = NonNullable<Parameters<typeof createMessageWithAttachment>[0]["db"]>;
const WHATSAPP_HISTORY_WINDOW_MS = 24 * 60 * 60 * 1000;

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

function isWithinHistoryWindow(record: EvolutionHistoryMessage) {
  if (!record.messageTimestamp) return false;
  return Date.now() - record.messageTimestamp * 1000 <= WHATSAPP_HISTORY_WINDOW_MS;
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
  .inputValidator((input: unknown) => whatsappSendSchema.parse(input))
  .handler(async ({ data, context }) => {
    return sendWhatsappMessageForUser({
      db: context.supabase as WhatsappDbClient,
      userId: context.userId,
      data,
    });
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
    return syncWhatsappHistoryForUser(context.supabase as WhatsappDbClient, data.limit);
  });

export const purgeIgnoredWhatsappConversations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return purgeIgnoredWhatsappConversationsForUser(context.supabase as WhatsappDbClient);
  });

export async function syncWhatsappHistoryForUser(db: WhatsappDbClient, limit: number) {
  const result = await fetchEvolutionMessages(limit);
  const records = result.messages?.records ?? [];
  let imported = 0;
  let ignored = 0;

  for (const record of records.slice().reverse()) {
    if (!isWithinHistoryWindow(record)) {
      ignored++;
      continue;
    }

    if (shouldIgnoreWhatsappRecord(record)) {
      const remoteJid = record.key?.remoteJidAlt ?? record.key?.remoteJid ?? "";
      await purgeWhatsappConversation({
        phone: extractPhoneFromJid(remoteJid),
        providerChatId: remoteJid,
        db,
      });
      for (const phone of getWhatsappRecordPhones(record)) {
        await purgeWhatsappConversation({ phone, db });
      }
      ignored++;
      continue;
    }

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
}

export async function purgeIgnoredWhatsappConversationsForUser(db: WhatsappDbClient) {
  let deleted = 0;

  for (const phone of getIgnoredWhatsappPhones()) {
    deleted += await purgeWhatsappConversation({ phone, db });
  }

  return { deleted };
}

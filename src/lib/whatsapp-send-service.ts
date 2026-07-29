import { z } from "zod";
import {
  sendEvolutionMedia,
  sendEvolutionText,
} from "@/lib/evolution-api";
import {
  createMessageWithAttachment,
  updateMessageStatus,
} from "@/lib/whatsapp-conversations";
import { normalizeWhatsappPhone } from "@/lib/whatsapp-format";
import { whatsappAttachmentInputSchema } from "@/lib/whatsapp-media";
import { isIgnoredWhatsappPhoneValue } from "@/lib/whatsapp-privacy-filter";

export const whatsappSendSchema = z.object({
  conversationId: z.string().uuid(),
  phone: z.string().min(5),
  body: z.string().trim().optional().default(""),
  messageType: z.enum(["text", "image", "audio", "document"]).default("text"),
  attachment: whatsappAttachmentInputSchema.optional().nullable(),
});

export type WhatsappSendInput = z.infer<typeof whatsappSendSchema>;
type WhatsappDbClient = NonNullable<Parameters<typeof createMessageWithAttachment>[0]["db"]>;

async function getUserProfileId(db: WhatsappDbClient, userId: string) {
  const { data, error } = await db
    .from("profiles")
    .select("id")
    .or(`id.eq.${userId},user_id.eq.${userId}`)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

function getProviderMessageId(result: { key?: { id?: string }; id?: string } | null | undefined) {
  return result?.key?.id ?? result?.id ?? null;
}

export async function sendWhatsappMessageForUser(input: {
  db: WhatsappDbClient;
  userId: string;
  data: WhatsappSendInput;
}) {
  const { db, data, userId } = input;
  if (isIgnoredWhatsappPhoneValue(data.phone)) {
    throw new Error("Este contato esta bloqueado no modulo WhatsApp.");
  }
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
    sentBy: await getUserProfileId(db, userId),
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
}

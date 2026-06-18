import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sendEvolutionMedia, sendEvolutionText } from "@/lib/evolution-api";
import { createMessageWithAttachment, updateMessageStatus } from "@/lib/whatsapp-conversations";
import { normalizeWhatsappPhone } from "@/lib/whatsapp-format";
import { whatsappAttachmentInputSchema } from "@/lib/whatsapp-media";

const sendSchema = z.object({
  conversationId: z.string().uuid(),
  phone: z.string().min(5),
  body: z.string().trim().optional().default(""),
  messageType: z.enum(["text", "image", "audio", "document"]).default("text"),
  attachment: whatsappAttachmentInputSchema.optional().nullable(),
});

function getProviderMessageId(result: { key?: { id?: string }; id?: string } | null | undefined) {
  return result?.key?.id ?? result?.id ?? null;
}

export const sendWhatsappMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => sendSchema.parse(input))
  .handler(async ({ data, context }) => {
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
      });
      return { message, attachment: pending.attachment };
    } catch (error) {
      const failureReason =
        error instanceof Error ? error.message : "Nao foi possivel enviar via WhatsApp.";
      const message = await updateMessageStatus({
        messageId: pending.message.id,
        status: "failed",
        failureReason,
      });
      throw new Error(failureReason, { cause: { message, attachment: pending.attachment } });
    }
  });

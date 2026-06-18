import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { normalizeWhatsappPhone } from "@/lib/whatsapp-format";
import { sanitizeAttachmentInput, type WhatsappAttachmentInput } from "@/lib/whatsapp-media";

export async function findOrCreateConversation(input: {
  phone: string;
  displayName?: string | null;
  providerChatId?: string | null;
}) {
  const normalizedPhone = normalizeWhatsappPhone(input.phone);
  const { data: existing, error } = await supabaseAdmin
    .from("conversations")
    .select("*")
    .eq("normalized_phone", normalizedPhone)
    .maybeSingle();
  if (error) throw error;
  if (existing) {
    const { data } = await supabaseAdmin
      .from("conversations")
      .update({
        display_name: input.displayName || existing.display_name,
        provider_chat_id: input.providerChatId || existing.provider_chat_id,
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    return data ?? existing;
  }

  const { data, error: insertError } = await supabaseAdmin
    .from("conversations")
    .insert({
      phone: normalizedPhone,
      normalized_phone: normalizedPhone,
      display_name: input.displayName ?? null,
      provider_chat_id: input.providerChatId ?? null,
    })
    .select("*")
    .single();
  if (insertError) throw insertError;
  return data;
}

export async function createMessageWithAttachment(input: {
  conversationId: string;
  direction: "in" | "out";
  body?: string | null;
  messageType?: "text" | "image" | "audio" | "document";
  status?: "received" | "pending" | "sent" | "failed";
  externalId?: string | null;
  sentBy?: string | null;
  providerPayload?: Json;
  attachment?: WhatsappAttachmentInput | null;
}) {
  const messageType = input.messageType ?? "text";
  const { data: message, error } = await supabaseAdmin
    .from("messages")
    .insert({
      conversation_id: input.conversationId,
      direction: input.direction,
      body: input.body ?? "",
      message_type: messageType,
      status: input.status ?? (input.direction === "in" ? "received" : "pending"),
      external_id: input.externalId ?? null,
      sent_by: input.sentBy ?? null,
      provider_payload: input.providerPayload ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;

  let attachment = null;
  if (input.attachment && messageType !== "text") {
    const { data, error: attachmentError } = await supabaseAdmin
      .from("message_attachments")
      .insert({ message_id: message.id, ...sanitizeAttachmentInput(input.attachment) })
      .select("*")
      .single();
    if (attachmentError) throw attachmentError;
    attachment = data;
  }

  await supabaseAdmin
    .from("conversations")
    .update({
      last_message_at: new Date().toISOString(),
      last_message_preview:
        input.body || input.attachment?.caption || input.attachment?.fileName || "",
      last_message_type: messageType,
    })
    .eq("id", input.conversationId);

  if (input.direction === "in") {
    const { data: conv } = await supabaseAdmin
      .from("conversations")
      .select("unread_count")
      .eq("id", input.conversationId)
      .single();
    await supabaseAdmin
      .from("conversations")
      .update({ unread_count: Number(conv?.unread_count ?? 0) + 1 })
      .eq("id", input.conversationId);
  }

  return { message, attachment };
}

export async function updateMessageStatus(input: {
  messageId: string;
  status: "sent" | "failed";
  externalId?: string | null;
  failureReason?: string | null;
}) {
  const update: {
    status: "sent" | "failed";
    external_id?: string | null;
    delivered_at?: string | null;
    failed_at?: string | null;
    failure_reason?: string | null;
  } =
    input.status === "sent"
      ? {
          status: "sent",
          external_id: input.externalId ?? null,
          delivered_at: new Date().toISOString(),
          failed_at: null,
          failure_reason: null,
        }
      : {
          status: "failed",
          failed_at: new Date().toISOString(),
          failure_reason: input.failureReason ?? "Falha ao enviar mensagem.",
        };
  const { data, error } = await supabaseAdmin
    .from("messages")
    .update(update)
    .eq("id", input.messageId)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

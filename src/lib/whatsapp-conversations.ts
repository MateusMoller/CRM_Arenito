import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { sanitizeWhatsappContactName } from "@/lib/whatsapp-contact-identity";
import { normalizeWhatsappPhone } from "@/lib/whatsapp-format";
import { sanitizeAttachmentInput, type WhatsappAttachmentInput } from "@/lib/whatsapp-media";

type WhatsappDbClient = typeof supabaseAdmin;

function isMissingProfileColumnError(error: unknown) {
  const message = String((error as { message?: string; code?: string })?.message ?? error);
  const code = String((error as { code?: string })?.code ?? "");
  return (
    code === "PGRST204" ||
    code === "42703" ||
    message.includes("profile_name") ||
    message.includes("profile_picture_url")
  );
}

export async function findOrCreateConversation(input: {
  phone: string;
  displayName?: string | null;
  profileName?: string | null;
  profilePictureUrl?: string | null;
  providerChatId?: string | null;
  db?: WhatsappDbClient;
}) {
  const db = input.db ?? supabaseAdmin;
  const normalizedPhone = normalizeWhatsappPhone(input.phone);
  const displayName = sanitizeWhatsappContactName(input.displayName, normalizedPhone);
  const profileName = sanitizeWhatsappContactName(input.profileName, normalizedPhone);
  const profilePictureUrl = input.profilePictureUrl?.trim() || null;
  const { data: existing, error } = await db
    .from("conversations")
    .select("*")
    .eq("normalized_phone", normalizedPhone)
    .maybeSingle();
  if (error) throw error;
  if (existing) {
    const update = {
      display_name: displayName || existing.display_name,
      profile_name: profileName || existing.profile_name,
      profile_picture_url: profilePictureUrl || existing.profile_picture_url,
      provider_chat_id: input.providerChatId || existing.provider_chat_id,
    };
    let { data, error: updateError } = await db
      .from("conversations")
      .update(update)
      .eq("id", existing.id)
      .select("*")
      .single();
    if (updateError && isMissingProfileColumnError(updateError)) {
      const retry = await db
        .from("conversations")
        .update({
          display_name: displayName || existing.display_name,
          provider_chat_id: input.providerChatId || existing.provider_chat_id,
        })
        .eq("id", existing.id)
        .select("*")
        .single();
      data = retry.data;
      updateError = retry.error;
    }
    if (updateError) throw updateError;
    if (!data) throw new Error("Nao foi possivel atualizar a conversa WhatsApp.");
    return data ?? existing;
  }

  const insert = {
    phone: normalizedPhone,
    normalized_phone: normalizedPhone,
    display_name: displayName,
    profile_name: profileName,
    profile_picture_url: profilePictureUrl,
    provider_chat_id: input.providerChatId ?? null,
  };
  let { data, error: insertError } = await db
    .from("conversations")
    .insert(insert)
    .select("*")
    .single();
  if (insertError && isMissingProfileColumnError(insertError)) {
    const retry = await db
      .from("conversations")
      .insert({
        phone: normalizedPhone,
        normalized_phone: normalizedPhone,
        display_name: displayName,
        provider_chat_id: input.providerChatId ?? null,
      })
      .select("*")
      .single();
    data = retry.data;
    insertError = retry.error;
  }
  if (insertError) throw insertError;
  if (!data) throw new Error("Nao foi possivel criar a conversa WhatsApp.");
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
  createdAt?: string | null;
  db?: WhatsappDbClient;
}) {
  const db = input.db ?? supabaseAdmin;
  const messageType = input.messageType ?? "text";
  const { data: message, error } = await db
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
      created_at: input.createdAt ?? undefined,
    })
    .select("*")
    .single();
  if (error) throw error;

  let attachment = null;
  if (input.attachment && messageType !== "text") {
    const { data, error: attachmentError } = await db
      .from("message_attachments")
      .insert({ message_id: message.id, ...sanitizeAttachmentInput(input.attachment) })
      .select("*")
      .single();
    if (attachmentError) throw attachmentError;
    attachment = data;
  }

  await db
    .from("conversations")
    .update({
      last_message_at: input.createdAt ?? new Date().toISOString(),
      last_message_preview:
        input.body || input.attachment?.caption || input.attachment?.fileName || "",
      last_message_type: messageType,
    })
    .eq("id", input.conversationId);

  if (input.direction === "in") {
    const { data: conv } = await db
      .from("conversations")
      .select("unread_count")
      .eq("id", input.conversationId)
      .single();
    await db
      .from("conversations")
      .update({ unread_count: Number(conv?.unread_count ?? 0) + 1 })
      .eq("id", input.conversationId);
  }

  return { message, attachment };
}

export async function purgeWhatsappConversation(input: {
  phone?: string | null;
  providerChatId?: string | null;
  db?: WhatsappDbClient;
}) {
  const db = input.db ?? supabaseAdmin;
  const normalizedPhone = normalizeWhatsappPhone(input.phone);
  let deleted = 0;

  if (normalizedPhone) {
    const { count, error } = await db
      .from("conversations")
      .delete({ count: "exact" })
      .or(`normalized_phone.eq.${normalizedPhone},phone.eq.${normalizedPhone}`);
    if (error) throw error;
    deleted += count ?? 0;
  }

  if (input.providerChatId) {
    const { count, error } = await db
      .from("conversations")
      .delete({ count: "exact" })
      .eq("provider_chat_id", input.providerChatId);
    if (error) throw error;
    deleted += count ?? 0;
  }

  return deleted;
}

export async function updateMessageStatus(input: {
  messageId: string;
  status: "sent" | "failed";
  externalId?: string | null;
  failureReason?: string | null;
  db?: WhatsappDbClient;
}) {
  const db = input.db ?? supabaseAdmin;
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
  const { data, error } = await db
    .from("messages")
    .update(update)
    .eq("id", input.messageId)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { normalizeWhatsappPhone } from "@/lib/whatsapp-format";

const conversationSchema = z.object({ conversationId: z.string().uuid() });
const createSchema = z.object({
  conversationId: z.string().uuid(),
  name: z.string().trim().min(1),
});
const linkSchema = z.object({
  conversationId: z.string().uuid(),
  customerId: z.string().uuid(),
});

async function getConversation(conversationId: string) {
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select("*")
    .eq("id", conversationId)
    .single();
  if (error) throw error;
  return data;
}

export const findWhatsappCustomerMatches = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => conversationSchema.parse(input))
  .handler(async ({ data }) => {
    const conversation = await getConversation(data.conversationId);
    const normalized = conversation.normalized_phone ?? normalizeWhatsappPhone(conversation.phone);
    const { data: customers, error } = await supabaseAdmin
      .from("customers")
      .select("id,name,phone")
      .or(`phone.eq.${conversation.phone},phone.eq.${normalized}`)
      .limit(10);
    if (error) throw error;
    return { conversation, customers: customers ?? [] };
  });

export const createCustomerFromWhatsapp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createSchema.parse(input))
  .handler(async ({ data }) => {
    const conversation = await getConversation(data.conversationId);
    const phone = normalizeWhatsappPhone(conversation.phone);
    const { data: existing, error: lookupError } = await supabaseAdmin
      .from("customers")
      .select("id,name,phone")
      .eq("phone", phone)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existing) {
      throw new Error("Ja existe um cliente com este telefone. Vincule o cadastro existente.");
    }

    const { data: customer, error } = await supabaseAdmin
      .from("customers")
      .insert({ name: data.name.trim(), phone })
      .select("*")
      .single();
    if (error) throw error;

    await supabaseAdmin
      .from("conversations")
      .update({ customer_id: customer.id, linked_at: new Date().toISOString() })
      .eq("id", conversation.id);
    return customer;
  });

export const linkWhatsappCustomer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => linkSchema.parse(input))
  .handler(async ({ data }) => {
    const { data: customer, error: customerError } = await supabaseAdmin
      .from("customers")
      .select("*")
      .eq("id", data.customerId)
      .single();
    if (customerError) throw customerError;

    const { error } = await supabaseAdmin
      .from("conversations")
      .update({ customer_id: data.customerId, linked_at: new Date().toISOString() })
      .eq("id", data.conversationId);
    if (error) throw error;
    return customer;
  });

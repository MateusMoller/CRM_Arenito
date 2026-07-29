import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type CustomerRow = Tables<"customers">;
export type CustomerFormValues = TablesInsert<"customers">;

export function formatCurrency(value: number | string) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

type CustomerAddressLike = {
  address_street?: string | null;
  address_number?: string | null;
  address_complement?: string | null;
  address_neighborhood?: string | null;
  address_city?: string | null;
  address_state?: string | null;
  address_postal_code?: string | null;
};

export function formatCustomerAddress(customer: CustomerAddressLike) {
  const line1 = [customer.address_street, customer.address_number].filter(Boolean).join(", ");
  const line2 = [customer.address_neighborhood, customer.address_city, customer.address_state]
    .filter(Boolean)
    .join(" - ");
  const line3 = customer.address_postal_code ? `CEP ${customer.address_postal_code}` : "";
  return [line1, customer.address_complement, line2, line3].filter(Boolean).join(" | ");
}

export function normalizeCustomerDocument(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return digits.length === 11 || digits.length === 14 ? digits : "";
}

export function getCustomerDocumentType(value: string | null | undefined) {
  const digits = value?.replace(/\D/g, "") ?? "";
  if (digits.length === 11) return "CPF";
  if (digits.length === 14) return "CNPJ";
  return "CPF/CNPJ";
}

export function formatCustomerDocument(value: string | null | undefined) {
  if (!value) return "CPF/CNPJ nao informado";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }
  if (digits.length === 14) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  }
  return value;
}

export function getCustomerSaveErrorMessage(message: string) {
  const lowerMessage = message.toLowerCase();
  if (lowerMessage.includes("customers_cpf_unique")) {
    return "Ja existe um cliente com este CPF/CNPJ. Abra o cadastro existente.";
  }
  if (lowerMessage.includes("customers_phone_unique") || lowerMessage.includes("duplicate key")) {
    return "Ja existe um cliente com este telefone/WhatsApp. Abra o cadastro existente.";
  }
  return message;
}

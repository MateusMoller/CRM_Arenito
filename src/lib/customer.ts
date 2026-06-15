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

export function formatFreightEstimate(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "Frete nao informado";
  return formatCurrency(value);
}

export function hasAddressContext(customer: {
  address_street?: string | null;
  address_neighborhood?: string | null;
  address_city?: string | null;
  address_state?: string | null;
}) {
  return Boolean(
    customer.address_street?.trim() ||
    customer.address_neighborhood?.trim() ||
    customer.address_city?.trim() ||
    customer.address_state?.trim(),
  );
}

export function normalizeFreightEstimate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = Number(
    trimmed.includes(",") ? trimmed.replace(/\./g, "").replace(",", ".") : trimmed,
  );
  return Number.isFinite(normalized) ? normalized : Number.NaN;
}

export function getCustomerSaveErrorMessage(message: string) {
  const lowerMessage = message.toLowerCase();
  if (lowerMessage.includes("customers_phone_unique") || lowerMessage.includes("duplicate key")) {
    return "Ja existe um cliente com este telefone/WhatsApp. Abra o cadastro existente.";
  }
  if (lowerMessage.includes("customers_freight_estimate_positive")) {
    return "Informe um frete estimado maior que zero.";
  }
  return message;
}

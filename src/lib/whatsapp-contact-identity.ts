import { formatWhatsappPhone, normalizeWhatsappPhone } from "@/lib/whatsapp-format";

export type WhatsappIdentitySource = "customer" | "contact" | "conversation" | "phone";

export type WhatsappIdentityInput = {
  phone?: string | null;
  display_name?: string | null;
  profile_name?: string | null;
  profile_picture_url?: string | null;
  customer?: { name?: string | null } | null;
};

export type WhatsappContactIdentity = {
  displayName: string;
  secondaryLabel: string;
  avatarUrl: string | null;
  avatarFallback: string;
  source: WhatsappIdentitySource;
  isLinkedCustomer: boolean;
};

function cleanLabel(value: string | null | undefined) {
  const label = String(value ?? "").trim();
  return label.length > 0 ? label : null;
}

export function isUsableWhatsappContactName(
  value: string | null | undefined,
  phone?: string | null,
) {
  const label = cleanLabel(value);
  if (!label) return false;

  const normalizedLabel = normalizeWhatsappPhone(label);
  const normalizedPhone = normalizeWhatsappPhone(phone);
  const lower = label.toLowerCase();

  if (["voce", "você", "you", "me", "eu", "eu mesmo"].includes(lower)) return false;
  if (label.includes("@s.whatsapp.net") || label.includes("@c.us")) return false;
  if (normalizedPhone && normalizedLabel === normalizedPhone) return false;
  if (normalizedLabel.length >= 8 && normalizedLabel.length / label.length > 0.7) return false;
  if (/^[a-f0-9-]{12,}$/i.test(label)) return false;

  return true;
}

export function sanitizeWhatsappContactName(
  value: string | null | undefined,
  phone?: string | null,
) {
  return isUsableWhatsappContactName(value, phone) ? cleanLabel(value) : null;
}

function makeInitials(label: string) {
  const words = label
    .replace(/[+()_-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  if (words[0]?.length) return words[0].slice(0, 2).toUpperCase();

  const phone = normalizeWhatsappPhone(label);
  return phone.slice(-2) || "WA";
}

export function getWhatsappContactIdentity(input: WhatsappIdentityInput): WhatsappContactIdentity {
  const formattedPhone = formatWhatsappPhone(input.phone);
  const customerName = cleanLabel(input.customer?.name);
  const profileName = sanitizeWhatsappContactName(input.profile_name, input.phone);
  const displayName = sanitizeWhatsappContactName(input.display_name, input.phone);

  const resolvedName = customerName ?? profileName ?? displayName ?? formattedPhone ?? "Contato";
  const source: WhatsappIdentitySource = customerName
    ? "customer"
    : profileName
      ? "contact"
      : displayName
        ? "conversation"
        : "phone";

  const secondaryLabel =
    source === "phone"
      ? "Contato nao salvo"
      : formattedPhone || (source === "customer" ? "Cliente vinculado" : "Contato WhatsApp");

  return {
    displayName: resolvedName,
    secondaryLabel,
    avatarUrl: cleanLabel(input.profile_picture_url),
    avatarFallback: makeInitials(resolvedName || formattedPhone),
    source,
    isLinkedCustomer: Boolean(customerName),
  };
}

export function formatChatTime(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  if (isToday) {
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Ontem";

  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

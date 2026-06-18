export function normalizeWhatsappPhone(value: string | null | undefined) {
  return String(value ?? "").replace(/\D/g, "");
}

export function formatWhatsappPhone(value: string | null | undefined) {
  const phone = normalizeWhatsappPhone(value);
  if (!phone) return "";
  if (phone.length === 13 && phone.startsWith("55")) {
    return `+${phone.slice(0, 2)} (${phone.slice(2, 4)}) ${phone.slice(4, 9)}-${phone.slice(9)}`;
  }
  if (phone.length === 12 && phone.startsWith("55")) {
    return `+${phone.slice(0, 2)} (${phone.slice(2, 4)}) ${phone.slice(4, 8)}-${phone.slice(8)}`;
  }
  return phone.startsWith("55") ? `+${phone}` : phone;
}

export function phoneMatches(a: string | null | undefined, b: string | null | undefined) {
  return normalizeWhatsappPhone(a) === normalizeWhatsappPhone(b);
}

export function getConversationDisplayName(input: {
  customer?: { name?: string | null } | null;
  display_name?: string | null;
  phone?: string | null;
}) {
  return (
    input.customer?.name || input.display_name || formatWhatsappPhone(input.phone) || "Contato"
  );
}

export function extractPhoneFromJid(remoteJid: string | null | undefined) {
  return normalizeWhatsappPhone(String(remoteJid ?? "").split("@")[0]);
}

export function makeMessagePreview(input: {
  body?: string | null;
  message_type?: string | null;
  file_name?: string | null;
}) {
  const body = input.body?.trim();
  if (body) return body.slice(0, 120);
  if (input.file_name) return input.file_name;
  if (input.message_type === "image") return "Imagem";
  if (input.message_type === "audio") return "Audio";
  if (input.message_type === "document") return "Documento";
  return "Mensagem";
}

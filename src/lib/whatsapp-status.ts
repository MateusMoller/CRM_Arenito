export const WHATSAPP_SESSION_STATUS_LABELS: Record<string, string> = {
  disconnected: "Desconectado",
  qr_pending: "Aguardando QR Code",
  connected: "Conectado",
  reconnecting: "Reconectando",
  failed: "Falha na conexao",
};

export const WHATSAPP_QR_ATTEMPT_STATUS_LABELS: Record<string, string> = {
  pending: "Pendente",
  scanned: "Lido",
  expired: "Expirado",
  cancelled: "Cancelado",
  failed: "Falhou",
};

export const WHATSAPP_MESSAGE_STATUS_LABELS: Record<string, string> = {
  received: "Recebida",
  pending: "Enviando",
  sent: "Enviada",
  failed: "Falhou",
};

export const WHATSAPP_MESSAGE_TYPE_LABELS: Record<string, string> = {
  text: "Texto",
  image: "Imagem",
  audio: "Audio",
  document: "Documento",
};

export function isConnectedWhatsappStatus(status: string | null | undefined) {
  return status === "connected";
}

export function isMediaMessageType(type: string | null | undefined) {
  return type === "image" || type === "audio" || type === "document";
}

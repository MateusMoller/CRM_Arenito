type EvolutionConfig = {
  baseUrl: string;
  apiKey: string;
  instance: string;
};

type EvolutionRequestOptions = {
  method?: string;
  body?: unknown;
};

function getEvolutionConfig(): EvolutionConfig {
  const baseUrl = process.env.BAILEYS_API_URL || process.env.EVOLUTION_API_URL;
  const apiKey = process.env.BAILEYS_API_KEY || process.env.EVOLUTION_API_KEY;
  const instance = process.env.BAILEYS_INSTANCE || process.env.EVOLUTION_INSTANCE;

  if (!baseUrl || !apiKey || !instance) {
    throw new Error(
      "Integracao WhatsApp nao configurada. Defina BAILEYS_API_URL, BAILEYS_API_KEY e BAILEYS_INSTANCE.",
    );
  }

  return { baseUrl: baseUrl.replace(/\/$/, ""), apiKey, instance };
}

async function evolutionRequest<T>(path: string, options: EvolutionRequestOptions = {}) {
  const config = getEvolutionConfig();
  const url = `${config.baseUrl}${path}`;
  let res: Response;

  try {
    res = await fetch(url, {
      method: options.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        apikey: config.apiKey,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (error) {
    throw new Error(
      `Nao foi possivel conectar no provedor WhatsApp em ${config.baseUrl}. Verifique se o gateway Baileys esta rodando e se BAILEYS_API_URL aponta para a porta correta.`,
      { cause: error },
    );
  }

  const text = await res.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!res.ok) {
    const detail = typeof payload === "string" ? payload : JSON.stringify(payload);
    const contentType = res.headers.get("content-type") ?? "";
    const receivedHtml =
      contentType.includes("text/html") ||
      detail.trimStart().toLowerCase().startsWith("<!doctype html");

    if (receivedHtml) {
      throw new Error(
        `A URL configurada para o provedor WhatsApp (${config.baseUrl}) respondeu HTML com status ${res.status}. Isso normalmente indica porta/servico incorreto. Use a porta do gateway Baileys.`,
      );
    }

    throw new Error(`Provedor WhatsApp erro ${res.status}: ${detail.slice(0, 200)}`);
  }

  return payload as T;
}

export function getEvolutionInstanceName() {
  return process.env.BAILEYS_INSTANCE || process.env.EVOLUTION_INSTANCE || "default";
}

export async function connectEvolutionInstance() {
  const { instance } = getEvolutionConfig();
  return evolutionRequest<{
    pairingCode?: string;
    code?: string;
    count?: number;
    qrcode?: { base64?: string; code?: string; count?: number };
    base64?: string;
  }>(`/instance/connect/${encodeURIComponent(instance)}`);
}

export async function fetchEvolutionConnectionState() {
  const { instance } = getEvolutionConfig();
  return evolutionRequest<{
    instance?: { state?: string; status?: string; connectionStatus?: string };
    state?: string;
    status?: string;
    connectionStatus?: string;
  }>(`/instance/connectionState/${encodeURIComponent(instance)}`);
}

export async function logoutEvolutionInstance() {
  const { instance } = getEvolutionConfig();
  return evolutionRequest<unknown>(`/instance/logout/${encodeURIComponent(instance)}`, {
    method: "DELETE",
  });
}

export async function sendEvolutionText(input: { phone: string; body: string }) {
  const { instance } = getEvolutionConfig();
  return evolutionRequest<{ key?: { id?: string }; id?: string }>(
    `/message/sendText/${encodeURIComponent(instance)}`,
    {
      method: "POST",
      body: { number: input.phone, text: input.body },
    },
  );
}

export async function sendEvolutionMedia(input: {
  phone: string;
  mediaType: "image" | "audio" | "document";
  mediaUrl: string;
  caption?: string | null;
  fileName?: string | null;
}) {
  const { instance } = getEvolutionConfig();
  return evolutionRequest<{ key?: { id?: string }; id?: string }>(
    `/message/sendMedia/${encodeURIComponent(instance)}`,
    {
      method: "POST",
      body: {
        number: input.phone,
        mediatype: input.mediaType,
        media: input.mediaUrl,
        caption: input.caption ?? "",
        fileName: input.fileName ?? undefined,
      },
    },
  );
}

export type EvolutionHistoryMessage = {
  id?: string;
  key?: {
    id?: string;
    fromMe?: boolean;
    remoteJid?: string;
    remoteJidAlt?: string;
  };
  pushName?: string | null;
  profileName?: string | null;
  profilePictureUrl?: string | null;
  profilePicUrl?: string | null;
  picture?: string | null;
  messageType?: string;
  messageTimestamp?: number;
  message?: {
    conversation?: string;
    extendedTextMessage?: { text?: string };
    imageMessage?: {
      caption?: string;
      mimetype?: string;
      fileLength?: number | string;
      mediaKey?: string;
      url?: string;
    };
    audioMessage?: {
      mimetype?: string;
      fileLength?: number | string;
      mediaKey?: string;
      url?: string;
    };
    documentMessage?: {
      title?: string;
      fileName?: string;
      caption?: string;
      mimetype?: string;
      fileLength?: number | string;
      mediaKey?: string;
      url?: string;
    };
  };
};

export async function fetchEvolutionMessages(limit = 100) {
  const { instance } = getEvolutionConfig();
  return evolutionRequest<{
    messages?: {
      total?: number;
      pages?: number;
      currentPage?: number;
      records?: EvolutionHistoryMessage[];
    };
  }>(`/chat/findMessages/${encodeURIComponent(instance)}`, {
    method: "POST",
    body: {
      where: {},
      page: 1,
      offset: limit,
    },
  });
}

export type EvolutionSessionStatus = "connected" | "reconnecting" | "disconnected" | "failed";

export function mapEvolutionState(value: unknown): EvolutionSessionStatus {
  const state = String(value ?? "").toLowerCase();
  if (["open", "connected", "online"].includes(state)) return "connected";
  if (["connecting", "reconnecting"].includes(state)) return "reconnecting";
  if (["close", "closed", "disconnected"].includes(state)) return "disconnected";
  if (["failed", "error"].includes(state)) return "failed";
  return "disconnected";
}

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
  const baseUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE;

  if (!baseUrl || !apiKey || !instance) {
    throw new Error(
      "Integracao WhatsApp nao configurada. Defina EVOLUTION_API_URL, EVOLUTION_API_KEY e EVOLUTION_INSTANCE.",
    );
  }

  return { baseUrl: baseUrl.replace(/\/$/, ""), apiKey, instance };
}

async function evolutionRequest<T>(path: string, options: EvolutionRequestOptions = {}) {
  const config = getEvolutionConfig();
  const res = await fetch(`${config.baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      apikey: config.apiKey,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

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
    throw new Error(`Evolution API erro ${res.status}: ${detail.slice(0, 200)}`);
  }

  return payload as T;
}

export function getEvolutionInstanceName() {
  return getEvolutionConfig().instance;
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

export type EvolutionSessionStatus = "connected" | "reconnecting" | "disconnected" | "failed";

export function mapEvolutionState(value: unknown): EvolutionSessionStatus {
  const state = String(value ?? "").toLowerCase();
  if (["open", "connected", "online"].includes(state)) return "connected";
  if (["connecting", "reconnecting"].includes(state)) return "reconnecting";
  if (["close", "closed", "disconnected"].includes(state)) return "disconnected";
  if (["failed", "error"].includes(state)) return "failed";
  return "disconnected";
}

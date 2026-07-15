import { Boom } from "@hapi/boom";
import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from "baileys";
import http from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import pino from "pino";
import QRCode from "qrcode";

const port = Number(process.env.PORT || 8080);
const apiKey = process.env.BAILEYS_API_KEY || "";
const instanceName = process.env.BAILEYS_INSTANCE || "arenitos-moller";
const crmWebhookUrl = process.env.CRM_WEBHOOK_URL || "";
const webhookSecret = process.env.WHATSAPP_WEBHOOK_SECRET || "";
const logger = pino({ level: process.env.LOG_LEVEL || "info" });

const authDir = path.resolve("auth", instanceName);
const dataDir = path.resolve("data");
const messagesPath = path.join(dataDir, `${instanceName}-messages.json`);

let sock = null;
let latestQr = null;
let latestQrBase64 = null;
let qrCount = 0;
let connectionState = "disconnected";
let reconnecting = false;
let recentMessages = [];

function json(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(payload));
}

function text(res, status, payload) {
  res.writeHead(status, { "content-type": "text/plain" });
  res.end(payload);
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  return JSON.parse(raw);
}

function assertAuth(req) {
  const received =
    req.headers.apikey ||
    req.headers["x-api-key"] ||
    req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!apiKey || received !== apiKey) {
    const error = new Error("unauthorized");
    error.statusCode = 401;
    throw error;
  }
}

function toJid(number) {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits) throw new Error("number is required");
  return `${digits}@s.whatsapp.net`;
}

function getMessageContent(message) {
  if (!message) return null;
  if (message.conversation) return { type: "text", text: message.conversation };
  if (message.extendedTextMessage?.text) {
    return { type: "text", text: message.extendedTextMessage.text };
  }
  if (message.imageMessage) return { type: "image", text: message.imageMessage.caption || "" };
  if (message.audioMessage) return { type: "audio", text: "" };
  if (message.documentMessage) {
    return {
      type: "document",
      text: message.documentMessage.caption || message.documentMessage.title || "",
    };
  }
  return null;
}

async function loadMessages() {
  await mkdir(dataDir, { recursive: true });
  try {
    recentMessages = JSON.parse(await readFile(messagesPath, "utf8"));
  } catch {
    recentMessages = [];
  }
}

async function saveMessages() {
  await mkdir(dataDir, { recursive: true });
  await writeFile(messagesPath, JSON.stringify(recentMessages.slice(-1000)), "utf8");
}

async function forwardWebhook(record) {
  if (!crmWebhookUrl || !webhookSecret || record.key?.fromMe) return;
  try {
    await fetch(crmWebhookUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-whatsapp-webhook-secret": webhookSecret,
      },
      body: JSON.stringify({
        event: "messages.upsert",
        instance: instanceName,
        data: record,
      }),
    });
  } catch (error) {
    logger.warn({ error }, "failed to forward message to CRM webhook");
  }
}

async function connectSocket() {
  if (reconnecting) return;
  reconnecting = true;
  await mkdir(authDir, { recursive: true });
  await loadMessages();

  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger,
    browser: ["Arenitos Moller CRM", "Chrome", "1.0.0"],
  });

  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      latestQr = qr;
      qrCount += 1;
      latestQrBase64 = await QRCode.toDataURL(qr);
      connectionState = "connecting";
    }
    if (connection === "open") {
      latestQr = null;
      latestQrBase64 = null;
      connectionState = "connected";
    }
    if (connection === "close") {
      const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
      connectionState = "disconnected";
      if (statusCode !== DisconnectReason.loggedOut) {
        reconnecting = false;
        setTimeout(() => connectSocket().catch((error) => logger.error({ error })), 1500);
        return;
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    for (const message of messages) {
      const content = getMessageContent(message.message);
      if (!content || !message.key?.id) continue;
      recentMessages.push(message);
      recentMessages = recentMessages.slice(-1000);
      await forwardWebhook(message);
    }
    await saveMessages();
  });

  reconnecting = false;
}

async function sendMedia(body) {
  const jid = toJid(body.number);
  const url = body.media;
  if (!url) throw new Error("media is required");
  if (body.mediatype === "image") {
    return sock.sendMessage(jid, { image: { url }, caption: body.caption || "" });
  }
  if (body.mediatype === "audio") {
    return sock.sendMessage(jid, { audio: { url }, mimetype: body.mimeType || "audio/mpeg" });
  }
  return sock.sendMessage(jid, {
    document: { url },
    fileName: body.fileName || "arquivo",
    mimetype: body.mimeType || "application/octet-stream",
    caption: body.caption || "",
  });
}

async function route(req, res) {
  const url = new URL(req.url || "/", `http://${req.headers.host}`);
  if (url.pathname === "/" || url.pathname === "/health") {
    return json(res, 200, { status: 200, message: "Baileys gateway is working", instanceName });
  }

  assertAuth(req);

  if (url.pathname === `/instance/connect/${instanceName}`) {
    await connectSocket();
    return json(res, 200, {
      qrcode: { base64: latestQrBase64, code: latestQr, count: qrCount },
      base64: latestQrBase64,
      code: latestQr,
      count: qrCount,
    });
  }

  if (url.pathname === `/instance/connectionState/${instanceName}`) {
    return json(res, 200, {
      instance: { state: connectionState, status: connectionState, connectionStatus: connectionState },
      state: connectionState,
      status: connectionState,
      connectionStatus: connectionState,
    });
  }

  if (url.pathname === `/instance/logout/${instanceName}` && req.method === "DELETE") {
    await sock?.logout();
    latestQr = null;
    latestQrBase64 = null;
    connectionState = "disconnected";
    return json(res, 200, { status: "disconnected" });
  }

  if (url.pathname === `/message/sendText/${instanceName}` && req.method === "POST") {
    if (!sock || connectionState !== "connected") throw new Error("WhatsApp is not connected");
    const body = await readJson(req);
    const result = await sock.sendMessage(toJid(body.number), { text: body.text || "" });
    return json(res, 200, result);
  }

  if (url.pathname === `/message/sendMedia/${instanceName}` && req.method === "POST") {
    if (!sock || connectionState !== "connected") throw new Error("WhatsApp is not connected");
    const body = await readJson(req);
    const result = await sendMedia(body);
    return json(res, 200, result);
  }

  if (url.pathname === `/chat/findMessages/${instanceName}` && req.method === "POST") {
    const body = await readJson(req);
    const limit = Math.max(1, Math.min(Number(body.offset || 100), 500));
    const records = recentMessages.slice(-limit);
    return json(res, 200, {
      messages: {
        total: recentMessages.length,
        pages: 1,
        currentPage: 1,
        records,
      },
    });
  }

  return text(res, 404, "not found");
}

await connectSocket().catch((error) => logger.error({ error }, "initial socket connection failed"));

http
  .createServer((req, res) => {
    route(req, res).catch((error) => {
      const status = error.statusCode || 500;
      logger.error({ error }, "request failed");
      json(res, status, { error: error.message || "internal error" });
    });
  })
  .listen(port, () => logger.info({ port, instanceName }, "baileys gateway listening"));

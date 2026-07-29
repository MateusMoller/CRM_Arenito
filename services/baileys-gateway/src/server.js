import { Boom } from "@hapi/boom";
import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from "baileys";
import http from "node:http";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import pino from "pino";
import QRCode from "qrcode";

const port = Number(process.env.PORT || 8080);
const apiKey = process.env.BAILEYS_API_KEY || "";
const instanceName = process.env.BAILEYS_INSTANCE || "arenitos-moller";
const crmWebhookUrl = process.env.CRM_WEBHOOK_URL || "";
const webhookSecret = process.env.WHATSAPP_WEBHOOK_SECRET || "";
const logger = pino({ level: process.env.LOG_LEVEL || "info" });
const ignoredNumbers = new Set(
  String(process.env.BAILEYS_IGNORED_NUMBERS || process.env.WHATSAPP_IGNORED_NUMBERS || "")
    .split(",")
    .map((number) => number.replace(/\D/g, ""))
    .filter(Boolean),
);

const authDir = path.resolve("auth", instanceName);
const dataDir = path.resolve("data");
const messagesPath = path.join(dataDir, `${instanceName}-messages.json`);
const historyWindowMs = 24 * 60 * 60 * 1000;

let sock = null;
let latestQr = null;
let latestQrBase64 = null;
let qrCount = 0;
let connectionState = "disconnected";
let reconnecting = false;
let recentMessages = [];
const ignoredChatJids = new Set();

const ignoredPrivacyKeys = new Set([
  "chatlocksettings",
  "lockchataction",
  "locked",
  "muted",
  "ismuted",
]);
const muteTimestampKeys = new Set(["mute", "muteendtime", "muteendtimestamp", "muteendtimems"]);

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

function maskPhone(number) {
  const digits = String(number || "").replace(/\D/g, "");
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}...${digits.slice(-4)}`;
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null;
}

function isActivePrivacyValue(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized !== "" && normalized !== "0" && normalized !== "false" && normalized !== "off";
  }
  return isPlainObject(value);
}

function hasIgnoredPrivacyMarker(value, visited = new WeakSet()) {
  if (!isPlainObject(value)) return false;
  if (visited.has(value)) return false;
  visited.add(value);

  for (const [key, entry] of Object.entries(value)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (ignoredPrivacyKeys.has(normalizedKey) && isActivePrivacyValue(entry)) return true;
    if (muteTimestampKeys.has(normalizedKey) && isActivePrivacyValue(entry)) return true;
    if (isPlainObject(entry) && hasIgnoredPrivacyMarker(entry, visited)) return true;
  }

  return false;
}

function getChatJid(record) {
  return record?.id || record?.jid || record?.key?.remoteJidAlt || record?.key?.remoteJid || "";
}

function getRecordJids(record) {
  return [
    record?.id,
    record?.jid,
    record?.remoteJid,
    record?.remoteJidAlt,
    record?.participant,
    record?.participantAlt,
    record?.key?.remoteJid,
    record?.key?.remoteJidAlt,
    record?.key?.participant,
    record?.key?.participantAlt,
  ].filter(Boolean);
}

function hasIgnoredNumber(record) {
  if (!ignoredNumbers.size) return false;
  return getRecordJids(record)
    .map((jid) => String(jid).split("@")[0].replace(/\D/g, ""))
    .some((phone) => ignoredNumbers.has(phone));
}

function toTimestampMs(value) {
  if (!value) return null;
  if (typeof value === "number") return value < 10_000_000_000 ? value * 1000 : value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return null;
    return parsed < 10_000_000_000 ? parsed * 1000 : parsed;
  }
  if (isPlainObject(value) && typeof value.toNumber === "function") {
    const parsed = value.toNumber();
    return parsed < 10_000_000_000 ? parsed * 1000 : parsed;
  }
  return null;
}

function getMessageTimestampMs(record) {
  return toTimestampMs(record?.messageTimestamp || record?.message?.messageTimestamp);
}

function isWithinHistoryWindow(record) {
  const timestamp = getMessageTimestampMs(record);
  if (!timestamp) return true;
  return Date.now() - timestamp <= historyWindowMs;
}

async function ignoreChat(record) {
  const jid = getChatJid(record);
  if (!jid) return;
  ignoredChatJids.add(jid);
  recentMessages = recentMessages.filter((message) => getChatJid(message) !== jid);
  await saveMessages();
}

function shouldIgnoreRecord(record) {
  const jid = getChatJid(record);
  return (jid && ignoredChatJids.has(jid)) || hasIgnoredNumber(record) || hasIgnoredPrivacyMarker(record);
}

function addRecentMessage(message) {
  if (shouldIgnoreRecord(message) || !isWithinHistoryWindow(message)) return false;
  const content = getMessageContent(message.message);
  const messageId = message.key?.id;
  if (!content || !messageId) return false;
  if (recentMessages.some((record) => record.key?.id === messageId)) return false;
  recentMessages.push(message);
  recentMessages = recentMessages
    .filter((record) => !shouldIgnoreRecord(record) && isWithinHistoryWindow(record))
    .slice(-1000);
  return true;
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
    recentMessages = JSON.parse(await readFile(messagesPath, "utf8")).filter(
      (record) => !shouldIgnoreRecord(record) && isWithinHistoryWindow(record),
    );
  } catch {
    recentMessages = [];
  }
}

async function saveMessages() {
  await mkdir(dataDir, { recursive: true });
  recentMessages = recentMessages
    .filter((record) => !shouldIgnoreRecord(record) && isWithinHistoryWindow(record))
    .slice(-1000);
  await writeFile(messagesPath, JSON.stringify(recentMessages), "utf8");
}

async function clearLocalMessages() {
  recentMessages = [];
  ignoredChatJids.clear();
  await mkdir(dataDir, { recursive: true });
  await writeFile(messagesPath, "[]", "utf8");
}

async function clearAuthState() {
  await rm(authDir, { recursive: true, force: true });
  await mkdir(authDir, { recursive: true });
  sock = null;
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
  if (sock && ["connected", "connecting"].includes(connectionState)) return;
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
  sock.ev.on("messaging-history.set", async ({ chats, messages }) => {
    for (const chat of chats || []) {
      if (hasIgnoredPrivacyMarker(chat)) await ignoreChat(chat);
    }
    for (const message of messages || []) {
      if (shouldIgnoreRecord(message)) await ignoreChat(message);
      else addRecentMessage(message);
    }
    await saveMessages();
  });
  sock.ev.on("chats.upsert", async (chats) => {
    for (const chat of chats || []) {
      if (hasIgnoredPrivacyMarker(chat)) await ignoreChat(chat);
    }
  });
  sock.ev.on("chats.update", async (chats) => {
    for (const chat of chats || []) {
      if (hasIgnoredPrivacyMarker(chat)) await ignoreChat(chat);
    }
  });
  sock.ev.on("chats.lock", async (chat) => {
    if (chat?.locked) await ignoreChat(chat);
  });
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
      reconnecting = false;
    }
    if (connection === "close") {
      const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
      connectionState = "disconnected";
      sock = null;
      if (statusCode !== DisconnectReason.loggedOut) {
        reconnecting = false;
        setTimeout(() => connectSocket().catch((error) => logger.error({ error })), 1500);
        return;
      }
      await clearLocalMessages();
      await clearAuthState();
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    for (const message of messages) {
      if (shouldIgnoreRecord(message)) {
        await ignoreChat(message);
        continue;
      }
      if (addRecentMessage(message)) await forwardWebhook(message);
    }
    await saveMessages();
  });

  reconnecting = false;
}

async function waitForQrOrConnection(timeoutMs = 15_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (latestQr || latestQrBase64 || connectionState === "connected") return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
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
    await waitForQrOrConnection();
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
    try {
      await sock?.logout();
    } finally {
      await clearLocalMessages();
      await clearAuthState();
    }
    latestQr = null;
    latestQrBase64 = null;
    reconnecting = false;
    connectionState = "disconnected";
    return json(res, 200, { status: "disconnected", clearedMessages: true, clearedAuth: true });
  }

  if (url.pathname === `/message/sendText/${instanceName}` && req.method === "POST") {
    if (!sock || connectionState !== "connected") throw new Error("WhatsApp is not connected");
    const body = await readJson(req);
    logger.info({ number: maskPhone(body.number), type: "text" }, "sending whatsapp message");
    const result = await sock.sendMessage(toJid(body.number), { text: body.text || "" });
    logger.info({ number: maskPhone(body.number), id: result?.key?.id }, "whatsapp message sent");
    return json(res, 200, result);
  }

  if (url.pathname === `/message/sendMedia/${instanceName}` && req.method === "POST") {
    if (!sock || connectionState !== "connected") throw new Error("WhatsApp is not connected");
    const body = await readJson(req);
    logger.info({ number: maskPhone(body.number), type: body.mediatype }, "sending whatsapp media");
    const result = await sendMedia(body);
    logger.info({ number: maskPhone(body.number), id: result?.key?.id }, "whatsapp media sent");
    return json(res, 200, result);
  }

  if (url.pathname === `/chat/findMessages/${instanceName}` && req.method === "POST") {
    const body = await readJson(req);
    const limit = Math.max(1, Math.min(Number(body.offset || 100), 500));
    const records = recentMessages
      .filter((record) => !shouldIgnoreRecord(record) && isWithinHistoryWindow(record))
      .slice(-limit);
    return json(res, 200, {
      messages: {
        total: records.length,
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

const IGNORED_PRIVACY_KEYS = new Set([
  "chatlocksettings",
  "lockchataction",
  "locked",
  "muted",
  "ismuted",
]);

const MUTE_TIMESTAMP_KEYS = new Set(["mute", "muteendtime", "muteendtimestamp", "muteendtimems"]);
function getEnv(name: string) {
  const processEnv =
    typeof process !== "undefined"
      ? (process.env as Record<string, string | undefined> | undefined)
      : undefined;
  return processEnv?.[name] ?? import.meta.env?.[name] ?? "";
}

const IGNORED_WHATSAPP_PHONES = new Set(
  String(
    getEnv("VITE_WHATSAPP_IGNORED_NUMBERS") ||
      getEnv("WHATSAPP_IGNORED_NUMBERS") ||
      getEnv("BAILEYS_IGNORED_NUMBERS") ||
      "",
  )
    .split(",")
    .map((phone) => phone.replace(/\D/g, ""))
    .filter(Boolean),
);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isActivePrimitive(value: unknown) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized !== "" && normalized !== "0" && normalized !== "false" && normalized !== "off";
  }
  return isObject(value);
}

export function hasIgnoredWhatsappPrivacyMarker(value: unknown, visited = new WeakSet<object>()) {
  if (!isObject(value)) return false;
  if (visited.has(value)) return false;
  visited.add(value);

  for (const [key, entry] of Object.entries(value)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (IGNORED_PRIVACY_KEYS.has(normalizedKey) && isActivePrimitive(entry)) return true;
    if (MUTE_TIMESTAMP_KEYS.has(normalizedKey) && isActivePrimitive(entry)) return true;
    if (isObject(entry) && hasIgnoredWhatsappPrivacyMarker(entry, visited)) return true;
  }

  return false;
}

export function getWhatsappRecordPhones(record: unknown) {
  if (!isObject(record)) return [];
  const key = isObject(record.key) ? record.key : {};
  return [
    record.id,
    record.jid,
    record.remoteJid,
    record.remoteJidAlt,
    record.participant,
    record.participantAlt,
    key.remoteJid,
    key.remoteJidAlt,
    key.participant,
    key.participantAlt,
  ]
    .filter(Boolean)
    .map((jid) => String(jid).split("@")[0].replace(/\D/g, ""))
    .filter(Boolean);
}

export function hasIgnoredWhatsappPhone(record: unknown) {
  if (!IGNORED_WHATSAPP_PHONES.size) return false;
  return getWhatsappRecordPhones(record).some((phone) => IGNORED_WHATSAPP_PHONES.has(phone));
}

export function isIgnoredWhatsappPhoneValue(value: string | null | undefined) {
  const phone = String(value ?? "").replace(/\D/g, "");
  return Boolean(phone && IGNORED_WHATSAPP_PHONES.has(phone));
}

export function getIgnoredWhatsappPhones() {
  return Array.from(IGNORED_WHATSAPP_PHONES);
}

export function shouldIgnoreWhatsappRecord(record: unknown) {
  return hasIgnoredWhatsappPhone(record) || hasIgnoredWhatsappPrivacyMarker(record);
}

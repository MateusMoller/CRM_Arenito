import { z } from "zod";

export const whatsappMediaTypeSchema = z.enum(["image", "audio", "document"]);

export const whatsappAttachmentInputSchema = z.object({
  mediaType: whatsappMediaTypeSchema,
  fileName: z.string().trim().max(180).optional().nullable(),
  mimeType: z.string().trim().max(120).optional().nullable(),
  sizeBytes: z.number().int().nonnegative().optional().nullable(),
  providerMediaId: z.string().trim().max(240).optional().nullable(),
  storagePath: z.string().trim().max(500).optional().nullable(),
  externalUrl: z.string().trim().max(1200).optional().nullable(),
  caption: z.string().trim().max(1000).optional().nullable(),
});

export type WhatsappAttachmentInput = z.infer<typeof whatsappAttachmentInputSchema>;

export function sanitizeAttachmentInput(input: WhatsappAttachmentInput) {
  const parsed = whatsappAttachmentInputSchema.parse(input);
  return {
    media_type: parsed.mediaType,
    file_name: parsed.fileName || null,
    mime_type: parsed.mimeType || null,
    size_bytes: parsed.sizeBytes ?? null,
    provider_media_id: parsed.providerMediaId || null,
    storage_path: parsed.storagePath || null,
    external_url: isUnsafeProviderUrl(parsed.externalUrl) ? null : parsed.externalUrl || null,
    caption: parsed.caption || null,
  };
}

export function isUnsafeProviderUrl(value: string | null | undefined) {
  if (!value) return false;
  const lower = value.toLowerCase();
  return lower.includes("apikey=") || lower.includes("token=") || lower.includes("authorization=");
}

export function getAttachmentText(input: Partial<WhatsappAttachmentInput>) {
  if (input.caption) return input.caption;
  if (input.fileName) return input.fileName;
  if (input.mediaType === "image") return "Imagem";
  if (input.mediaType === "audio") return "Audio";
  if (input.mediaType === "document") return "Documento";
  return "";
}

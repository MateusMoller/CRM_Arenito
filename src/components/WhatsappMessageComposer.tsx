import { FileUp, Send } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type WhatsappComposerAttachment = {
  mediaType: "image" | "audio" | "document";
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  externalUrl: string;
};

function mediaTypeFromFile(file: File): WhatsappComposerAttachment["mediaType"] {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  return "document";
}

export function WhatsappMessageComposer({
  disabled,
  sending,
  onSend,
}: {
  disabled?: boolean;
  sending?: boolean;
  onSend: (input: { body: string; attachment: WhatsappComposerAttachment | null }) => Promise<void>;
}) {
  const [body, setBody] = useState("");
  const [attachment, setAttachment] = useState<WhatsappComposerAttachment | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function pickFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        mediaType: mediaTypeFromFile(file),
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        externalUrl: String(reader.result ?? ""),
      });
    };
    reader.readAsDataURL(file);
  }

  async function submit() {
    if (disabled || sending || (!body.trim() && !attachment)) return;
    const currentBody = body;
    const currentAttachment = attachment;
    setBody("");
    setAttachment(null);
    await onSend({ body: currentBody, attachment: currentAttachment });
  }

  return (
    <div className="space-y-2 border-t p-3">
      {attachment && (
        <div className="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2 text-sm">
          <span className="min-w-0 truncate">{attachment.fileName}</span>
          <Button variant="ghost" size="sm" onClick={() => setAttachment(null)}>
            Remover
          </Button>
        </div>
      )}
      <div className="flex gap-2">
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept="image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
          onChange={(event) => pickFile(event.target.files?.[0])}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={disabled || sending}
          onClick={() => fileRef.current?.click()}
        >
          <FileUp className="size-4" />
        </Button>
        <Input
          placeholder={disabled ? "Conecte o WhatsApp para enviar" : "Mensagem..."}
          value={body}
          disabled={disabled || sending}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && submit()}
        />
        <Button disabled={disabled || sending || (!body.trim() && !attachment)} onClick={submit}>
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}

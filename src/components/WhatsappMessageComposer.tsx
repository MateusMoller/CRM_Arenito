import { FileUp, Send, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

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
    <div className="border-t bg-background px-3 py-2">
      {attachment && (
        <div className="mb-2 flex items-center justify-between gap-3 rounded-md border bg-muted/60 px-3 py-2 text-sm">
          <div className="min-w-0">
            <p className="truncate font-medium">{attachment.fileName}</p>
            <p className="text-xs text-muted-foreground">{attachment.mediaType}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setAttachment(null)}
            aria-label="Remover anexo"
          >
            <X className="size-4" />
          </Button>
        </div>
      )}

      <div className="flex items-end gap-2">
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
          className="mb-0.5 shrink-0 rounded-full"
          disabled={disabled || sending}
          onClick={() => fileRef.current?.click()}
          aria-label="Anexar arquivo"
        >
          <FileUp className="size-4" />
        </Button>
        <Textarea
          placeholder={disabled ? "Conecte o WhatsApp para enviar" : "Mensagem"}
          value={body}
          disabled={disabled || sending}
          rows={1}
          className="max-h-32 min-h-11 resize-none rounded-2xl bg-muted/60 px-4 py-3"
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <Button
          type="button"
          size="icon"
          className="mb-0.5 shrink-0 rounded-full bg-emerald-600 hover:bg-emerald-700"
          disabled={disabled || sending || (!body.trim() && !attachment)}
          onClick={submit}
          aria-label="Enviar mensagem"
        >
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}

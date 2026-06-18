import { FileText, ImageIcon, Music } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { WHATSAPP_MESSAGE_STATUS_LABELS } from "@/lib/whatsapp-status";

type Attachment = {
  id: string;
  media_type: string;
  file_name?: string | null;
  mime_type?: string | null;
  external_url?: string | null;
  storage_path?: string | null;
  caption?: string | null;
};

export type WhatsappMessage = {
  id: string;
  body: string;
  direction: string;
  created_at: string;
  message_type?: string | null;
  status?: string | null;
  failure_reason?: string | null;
  message_attachments?: Attachment[];
};

function AttachmentView({ attachment }: { attachment: Attachment }) {
  const url = attachment.external_url || attachment.storage_path || "";
  if (attachment.media_type === "image" && url) {
    return (
      <img src={url} alt={attachment.caption || "Imagem"} className="mt-2 max-h-56 rounded-md" />
    );
  }
  if (attachment.media_type === "audio" && url) {
    return <audio src={url} controls className="mt-2 w-full" />;
  }
  const Icon =
    attachment.media_type === "audio"
      ? Music
      : attachment.media_type === "image"
        ? ImageIcon
        : FileText;
  return (
    <div className="mt-2 flex items-center gap-2 rounded-md border bg-background/60 p-2 text-xs">
      <Icon className="size-4" />
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" className="truncate underline">
          {attachment.file_name || attachment.media_type}
        </a>
      ) : (
        <span className="truncate">{attachment.file_name || attachment.media_type}</span>
      )}
    </div>
  );
}

export function WhatsappMessageThread({ messages }: { messages: WhatsappMessage[] }) {
  return (
    <div className="space-y-2">
      {messages.map((message) => {
        const outgoing = message.direction === "out";
        return (
          <div key={message.id} className={`flex ${outgoing ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[82vw] rounded-lg px-3 py-2 text-sm sm:max-w-md ${
                outgoing ? "bg-primary text-primary-foreground" : "bg-muted"
              }`}
            >
              {message.body && <p className="whitespace-pre-wrap break-words">{message.body}</p>}
              {message.message_attachments?.map((attachment) => (
                <AttachmentView key={attachment.id} attachment={attachment} />
              ))}
              <div className="mt-1 flex items-center justify-between gap-2 text-[10px] opacity-75">
                <span>
                  {new Date(message.created_at).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                {outgoing && (
                  <Badge variant="secondary" className="px-1 py-0 text-[10px]">
                    {WHATSAPP_MESSAGE_STATUS_LABELS[message.status ?? "pending"] ?? message.status}
                  </Badge>
                )}
              </div>
              {message.status === "failed" && message.failure_reason && (
                <p className="mt-1 text-xs text-destructive-foreground/90">
                  {message.failure_reason}
                </p>
              )}
            </div>
          </div>
        );
      })}
      {messages.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">Sem mensagens ainda.</p>
      )}
    </div>
  );
}

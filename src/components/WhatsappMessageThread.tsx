import { AlertCircle, Check, CheckCheck, FileText, ImageIcon, Music } from "lucide-react";
import { cn } from "@/lib/utils";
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

function getAttachmentUrl(attachment: Attachment) {
  return attachment.external_url || attachment.storage_path || "";
}

function AttachmentView({ attachment, outgoing }: { attachment: Attachment; outgoing: boolean }) {
  const url = getAttachmentUrl(attachment);
  if (attachment.media_type === "image" && url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="mt-2 block overflow-hidden rounded-md"
      >
        <img
          src={url}
          alt={attachment.caption || "Imagem"}
          className="max-h-72 w-full max-w-sm object-cover"
        />
      </a>
    );
  }

  if (attachment.media_type === "audio" && url) {
    return (
      <div className="mt-2 rounded-md bg-background/60 p-2">
        <audio src={url} controls className="h-9 w-full min-w-56 max-w-full" />
      </div>
    );
  }

  const Icon =
    attachment.media_type === "audio"
      ? Music
      : attachment.media_type === "image"
        ? ImageIcon
        : FileText;
  const title = attachment.file_name || attachment.caption || attachment.media_type || "Arquivo";

  return (
    <div
      className={cn(
        "mt-2 flex items-center gap-2 rounded-md border p-2 text-xs",
        outgoing ? "border-emerald-200 bg-white/55" : "bg-background/70",
      )}
    >
      <Icon className="size-4 shrink-0" />
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" className="min-w-0 truncate underline">
          {title}
        </a>
      ) : (
        <span className="min-w-0 truncate">{title}</span>
      )}
    </div>
  );
}

function MessageStatus({ status }: { status?: string | null }) {
  if (status === "failed") return <AlertCircle className="size-3.5 text-destructive" />;
  if (status === "sent") return <CheckCheck className="size-3.5 text-sky-600" />;
  if (status === "received") return null;
  return <Check className="size-3.5 opacity-70" />;
}

export function WhatsappMessageThread({ messages }: { messages: WhatsappMessage[] }) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 px-3 py-4 sm:px-6">
      {messages.map((message) => {
        const outgoing = message.direction === "out";
        const time = new Date(message.created_at).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        });

        return (
          <div key={message.id} className={cn("flex", outgoing ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[86%] rounded-lg px-3 py-2 text-sm shadow-sm sm:max-w-[68%]",
                outgoing
                  ? "rounded-br-sm bg-emerald-100 text-emerald-950"
                  : "rounded-bl-sm bg-white text-foreground",
              )}
            >
              {message.body && (
                <p className="whitespace-pre-wrap break-words leading-relaxed">{message.body}</p>
              )}
              {message.message_attachments?.map((attachment) => (
                <AttachmentView key={attachment.id} attachment={attachment} outgoing={outgoing} />
              ))}

              <div
                className={cn(
                  "mt-1 flex items-center justify-end gap-1 text-[10px]",
                  outgoing ? "text-emerald-900/70" : "text-muted-foreground",
                )}
              >
                <span>{time}</span>
                {outgoing && <MessageStatus status={message.status} />}
              </div>

              {message.status === "failed" && message.failure_reason && (
                <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="size-3" />
                  {message.failure_reason ||
                    WHATSAPP_MESSAGE_STATUS_LABELS[message.status] ||
                    "Falha ao enviar"}
                </p>
              )}
            </div>
          </div>
        );
      })}

      {messages.length === 0 && (
        <div className="grid min-h-72 place-items-center text-center text-sm text-muted-foreground">
          <div>
            <p className="font-medium text-foreground">Sem mensagens ainda</p>
            <p className="mt-1 text-xs">Quando houver historico, ele aparecera aqui.</p>
          </div>
        </div>
      )}
    </div>
  );
}

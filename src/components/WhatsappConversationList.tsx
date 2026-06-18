import { MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getConversationDisplayName, formatWhatsappPhone } from "@/lib/whatsapp-format";
import { WHATSAPP_MESSAGE_TYPE_LABELS } from "@/lib/whatsapp-status";

export type WhatsappConversation = {
  id: string;
  phone: string;
  display_name?: string | null;
  last_message_at: string;
  last_message_preview?: string | null;
  last_message_type?: string | null;
  unread_count?: number | null;
  customer?: { id: string; name: string } | null;
};

export function WhatsappConversationList({
  conversations,
  activeId,
  onSelect,
}: {
  conversations: WhatsappConversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      {conversations.map((conversation) => (
        <button
          key={conversation.id}
          onClick={() => onSelect(conversation.id)}
          className={`w-full border-b px-4 py-3 text-left transition hover:bg-muted ${
            activeId === conversation.id ? "bg-muted" : ""
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {getConversationDisplayName(conversation)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {formatWhatsappPhone(conversation.phone)}
              </p>
            </div>
            {(conversation.unread_count ?? 0) > 0 && (
              <Badge className="shrink-0">{conversation.unread_count}</Badge>
            )}
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {WHATSAPP_MESSAGE_TYPE_LABELS[conversation.last_message_type ?? "text"] ?? "Mensagem"}:{" "}
            {conversation.last_message_preview || "Sem mensagens"}
          </p>
          {!conversation.customer && (
            <p className="mt-1 text-[11px] text-warning">Contato nao vinculado</p>
          )}
        </button>
      ))}

      {conversations.length === 0 && (
        <div className="grid flex-1 place-items-center p-4 text-center text-sm text-muted-foreground">
          <div>
            <MessageSquare className="mx-auto mb-2 size-10 opacity-30" />
            Nenhuma conversa.
          </div>
        </div>
      )}
    </div>
  );
}

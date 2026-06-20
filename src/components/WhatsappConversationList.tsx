import { MessageCircle, MessageSquareText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { WhatsappContactAvatar } from "@/components/WhatsappContactAvatar";
import { formatChatTime, getWhatsappContactIdentity } from "@/lib/whatsapp-contact-identity";
import { cn } from "@/lib/utils";
import { WHATSAPP_MESSAGE_TYPE_LABELS } from "@/lib/whatsapp-status";

export type WhatsappConversation = {
  id: string;
  phone: string;
  normalized_phone?: string | null;
  display_name?: string | null;
  profile_name?: string | null;
  profile_picture_url?: string | null;
  last_message_at: string;
  last_message_preview?: string | null;
  last_message_type?: string | null;
  unread_count?: number | null;
  customer?: { id: string; name: string } | null;
};

function getPreview(conversation: WhatsappConversation) {
  const typeLabel = WHATSAPP_MESSAGE_TYPE_LABELS[conversation.last_message_type ?? "text"] ?? "Msg";
  const preview = conversation.last_message_preview?.trim();
  if (!preview) return `${typeLabel}: Sem mensagens`;
  return conversation.last_message_type === "text" ? preview : `${typeLabel}: ${preview}`;
}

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
    <div className="min-h-0 flex-1 overflow-y-auto bg-background">
      {conversations.map((conversation) => {
        const identity = getWhatsappContactIdentity(conversation);
        const unreadCount = conversation.unread_count ?? 0;
        const active = activeId === conversation.id;

        return (
          <button
            key={conversation.id}
            onClick={() => onSelect(conversation.id)}
            className={cn(
              "group grid w-full grid-cols-[44px_1fr] gap-3 border-b px-3 py-3 text-left transition",
              "hover:bg-emerald-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active && "bg-emerald-50",
            )}
          >
            <WhatsappContactAvatar
              src={identity.avatarUrl}
              fallback={identity.avatarFallback}
              className="mt-0.5"
            />
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p
                    className={cn(
                      "truncate text-[15px] leading-5",
                      unreadCount > 0 ? "font-semibold text-foreground" : "font-medium",
                    )}
                  >
                    {identity.displayName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {identity.secondaryLabel}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={cn(
                      "text-[11px]",
                      unreadCount > 0 ? "font-medium text-emerald-700" : "text-muted-foreground",
                    )}
                  >
                    {formatChatTime(conversation.last_message_at)}
                  </span>
                  {unreadCount > 0 && (
                    <Badge className="h-5 min-w-5 rounded-full bg-emerald-600 px-1.5 text-[10px]">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="mt-1 flex min-w-0 items-center gap-1.5">
                <MessageCircle className="size-3.5 shrink-0 text-muted-foreground" />
                <p className="truncate text-xs text-muted-foreground">{getPreview(conversation)}</p>
              </div>

              {!identity.isLinkedCustomer && (
                <p className="mt-1 truncate text-[11px] text-amber-700">Contato nao vinculado</p>
              )}
            </div>
          </button>
        );
      })}

      {conversations.length === 0 && (
        <div className="grid min-h-full place-items-center p-6 text-center text-sm text-muted-foreground">
          <div className="max-w-56">
            <MessageSquareText className="mx-auto mb-3 size-10 opacity-35" />
            <p className="font-medium text-foreground">Nenhuma conversa</p>
            <p className="mt-1 text-xs">
              Conecte ou sincronize o WhatsApp para carregar atendimentos.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

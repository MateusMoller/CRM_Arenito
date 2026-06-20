import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  MoreVertical,
  ShoppingCart,
  UserPlus,
  UserRoundPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WhatsappContactAvatar } from "@/components/WhatsappContactAvatar";
import type { WhatsappConversation } from "@/components/WhatsappConversationList";
import { getWhatsappContactIdentity } from "@/lib/whatsapp-contact-identity";
import { formatWhatsappPhone } from "@/lib/whatsapp-format";

export function WhatsappChatHeader({
  conversation,
  connected,
  onBack,
  onSaveCustomer,
  onLinkCustomer,
  onCreateOrder,
}: {
  conversation: WhatsappConversation;
  connected: boolean;
  onBack: () => void;
  onSaveCustomer: () => void;
  onLinkCustomer: () => void;
  onCreateOrder: () => void;
}) {
  const identity = getWhatsappContactIdentity(conversation);
  const phone = formatWhatsappPhone(conversation.phone);

  return (
    <header className="flex min-h-16 items-center gap-3 border-b bg-background px-3 py-2 sm:px-4">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0 lg:hidden"
        onClick={onBack}
        aria-label="Voltar para conversas"
      >
        <ArrowLeft className="size-5" />
      </Button>

      <WhatsappContactAvatar
        src={identity.avatarUrl}
        fallback={identity.avatarFallback}
        className="size-10"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold sm:text-base">{identity.displayName}</p>
        <p className="truncate text-xs text-muted-foreground">
          {phone}
          {identity.isLinkedCustomer ? " · Cliente vinculado" : " · Contato nao vinculado"}
          {connected ? " · Online" : ""}
        </p>
      </div>

      <div className="hidden shrink-0 flex-wrap gap-2 sm:flex">
        {conversation.customer ? (
          <>
            <Button size="sm" variant="outline" asChild>
              <Link
                to="/customers/$id"
                params={{ id: conversation.customer.id }}
                search={{ fromChat: conversation.id } as never}
              >
                <Users className="mr-1 size-4" />
                Cliente
              </Link>
            </Button>
            <Button size="sm" onClick={onCreateOrder}>
              <ShoppingCart className="mr-1 size-4" />
              Pedido
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" onClick={onSaveCustomer}>
              <UserPlus className="mr-1 size-4" />
              Salvar
            </Button>
            <Button size="sm" variant="outline" onClick={onLinkCustomer}>
              <UserRoundPlus className="mr-1 size-4" />
              Vincular
            </Button>
          </>
        )}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" className="shrink-0 sm:hidden">
            <MoreVertical className="size-5" />
            <span className="sr-only">Acoes da conversa</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {conversation.customer ? (
            <>
              <DropdownMenuItem asChild>
                <Link
                  to="/customers/$id"
                  params={{ id: conversation.customer.id }}
                  search={{ fromChat: conversation.id } as never}
                >
                  <Users className="size-4" />
                  Abrir cliente
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onCreateOrder}>
                <ShoppingCart className="size-4" />
                Criar pedido
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem onClick={onSaveCustomer}>
                <UserPlus className="size-4" />
                Salvar como cliente
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onLinkCustomer}>
                <UserRoundPlus className="size-4" />
                Vincular cliente
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

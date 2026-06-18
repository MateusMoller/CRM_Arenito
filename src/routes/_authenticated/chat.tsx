/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { MessageSquare, ShoppingCart, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { NewOrderDialog } from "@/components/NewOrderDialog";
import { WhatsappConnectionPanel } from "@/components/WhatsappConnectionPanel";
import {
  WhatsappConversationList,
  type WhatsappConversation,
} from "@/components/WhatsappConversationList";
import { WhatsappCustomerDialog } from "@/components/WhatsappCustomerDialog";
import { WhatsappCustomerLinker } from "@/components/WhatsappCustomerLinker";
import {
  WhatsappMessageComposer,
  type WhatsappComposerAttachment,
} from "@/components/WhatsappMessageComposer";
import { WhatsappMessageThread } from "@/components/WhatsappMessageThread";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserRole } from "@/lib/roles";
import { sendWhatsappMessage } from "@/lib/whatsapp.functions";
import { normalizeWhatsappPhone, formatWhatsappPhone } from "@/lib/whatsapp-format";
import { getWhatsappSession } from "@/lib/whatsapp-session";

const searchSchema = z.object({
  phone: z.string().optional(),
  conversationId: z.string().optional(),
});

const db = supabase as any;

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({ meta: [{ title: "Chat WhatsApp - GestaoPro" }] }),
  validateSearch: searchSchema,
  component: Chat,
});

function Chat() {
  const qc = useQueryClient();
  const { phone, conversationId } = Route.useSearch();
  const [activeId, setActiveId] = useState<string | null>(conversationId ?? null);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: role = "Colaborador" } = useQuery({
    queryKey: ["current-user-role"],
    queryFn: getCurrentUserRole,
  });

  const { data: sessionState, refetch: refetchSession } = useQuery({
    queryKey: ["whatsapp-session"],
    queryFn: () => getWhatsappSession(),
    refetchInterval: 5000,
  });

  const connected = sessionState?.session?.status === "connected";

  const { data: conversations } = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      const { data, error } = await db
        .from("conversations")
        .select(
          "*, customer:customers(id,name), messages(id, body, created_at, message_type, status)",
        )
        .order("last_message_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as WhatsappConversation[];
    },
    refetchInterval: 4000,
  });

  useEffect(() => {
    if (!conversations) return;
    if (
      conversationId &&
      conversations.some((conversation) => conversation.id === conversationId)
    ) {
      setActiveId(conversationId);
      return;
    }
    if (phone) {
      const normalized = normalizeWhatsappPhone(phone);
      const existing = conversations.find(
        (conversation) =>
          normalizeWhatsappPhone(conversation.phone) === normalized ||
          normalizeWhatsappPhone((conversation as any).normalized_phone) === normalized,
      );
      if (existing) {
        setActiveId(existing.id);
        return;
      }
      (async () => {
        const { data: customer } = await db
          .from("customers")
          .select("id")
          .eq("phone", normalized)
          .maybeSingle();
        const { data } = await db
          .from("conversations")
          .insert({
            phone: normalized,
            normalized_phone: normalized,
            customer_id: customer?.id ?? null,
            linked_at: customer?.id ? new Date().toISOString() : null,
          })
          .select()
          .single();
        if (data) {
          setActiveId(data.id);
          qc.invalidateQueries({ queryKey: ["conversations"] });
        }
      })();
      return;
    }
    if (!activeId && conversations[0]) setActiveId(conversations[0].id);
  }, [phone, conversationId, conversations, activeId, qc]);

  const active = conversations?.find((conversation) => conversation.id === activeId) ?? null;

  const { data: messages } = useQuery({
    queryKey: ["messages", activeId],
    queryFn: async () => {
      if (!activeId) return [];
      const { data, error } = await db
        .from("messages")
        .select("*, message_attachments(*)")
        .eq("conversation_id", activeId)
        .order("created_at");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!activeId,
    refetchInterval: 3000,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function send(input: { body: string; attachment: WhatsappComposerAttachment | null }) {
    if (!active) return;
    setSending(true);
    try {
      await sendWhatsappMessage({
        data: {
          conversationId: active.id,
          phone: active.phone,
          body: input.body,
          messageType: input.attachment?.mediaType ?? "text",
          attachment: input.attachment
            ? {
                mediaType: input.attachment.mediaType,
                fileName: input.attachment.fileName,
                mimeType: input.attachment.mimeType,
                sizeBytes: input.attachment.sizeBytes,
                externalUrl: input.attachment.externalUrl,
                caption: input.body || null,
              }
            : null,
        },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nao foi possivel enviar mensagem");
    } finally {
      setSending(false);
      qc.invalidateQueries({ queryKey: ["messages", active.id] });
      qc.invalidateQueries({ queryKey: ["conversations"] });
    }
  }

  async function refreshCustomerState() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["conversations"] }),
      qc.invalidateQueries({ queryKey: ["messages", activeId] }),
    ]);
  }

  return (
    <div className="flex min-h-screen flex-col gap-4 p-3 sm:p-4 lg:p-6">
      <WhatsappConnectionPanel
        state={sessionState}
        role={role}
        onChanged={() => refetchSession()}
      />

      <div className="grid min-h-[calc(100vh-180px)] overflow-hidden rounded-lg border lg:grid-cols-[320px_1fr]">
        <aside className="flex min-h-72 flex-col border-b bg-muted/30 lg:border-b-0 lg:border-r">
          <div className="border-b p-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <MessageSquare className="size-4" />
              Conversas
            </h2>
            <p className="text-xs text-muted-foreground">Todos os atendimentos da empresa</p>
          </div>
          <WhatsappConversationList
            conversations={conversations ?? []}
            activeId={activeId}
            onSelect={setActiveId}
          />
        </aside>

        <main className="flex min-h-[560px] flex-col bg-background">
          {active ? (
            <>
              <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {active.customer?.name ??
                      active.display_name ??
                      formatWhatsappPhone(active.phone)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatWhatsappPhone(active.phone)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {active.customer ? (
                    <>
                      <Button size="sm" variant="outline" asChild>
                        <Link
                          to="/customers/$id"
                          params={{ id: active.customer.id }}
                          search={{ fromChat: active.id } as any}
                        >
                          <Users className="mr-1 size-4" />
                          Abrir cliente
                        </Link>
                      </Button>
                      <Button size="sm" onClick={() => setNewOrderOpen(true)}>
                        <ShoppingCart className="mr-1 size-4" />
                        Criar pedido
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" onClick={() => setCustomerOpen(true)}>
                        <UserPlus className="mr-1 size-4" />
                        Salvar como cliente
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setLinkOpen(true)}>
                        <Users className="mr-1 size-4" />
                        Vincular cliente
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4">
                <WhatsappMessageThread messages={messages ?? []} />
              </div>

              <WhatsappMessageComposer disabled={!connected} sending={sending} onSend={send} />

              <NewOrderDialog
                open={newOrderOpen}
                onOpenChange={setNewOrderOpen}
                customerId={active.customer?.id ?? null}
                onCreated={() =>
                  toast.success("Pedido criado para " + (active.customer?.name ?? active.phone))
                }
              />
              <WhatsappCustomerDialog
                open={customerOpen}
                onOpenChange={setCustomerOpen}
                conversation={active}
                onSaved={refreshCustomerState}
              />
              <WhatsappCustomerLinker
                open={linkOpen}
                onOpenChange={setLinkOpen}
                conversation={active}
                onLinked={refreshCustomerState}
              />
            </>
          ) : (
            <div className="grid flex-1 place-items-center text-muted-foreground">
              <Card className="p-6 text-center">
                <MessageSquare className="mx-auto mb-2 size-12 opacity-30" />
                <p>Selecione uma conversa</p>
              </Card>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { MessageSquare, RefreshCw, Wifi } from "lucide-react";
import { toast } from "sonner";
import { NewOrderDialog } from "@/components/NewOrderDialog";
import { WhatsappChatHeader } from "@/components/WhatsappChatHeader";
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
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserRole } from "@/lib/roles";
import { normalizeWhatsappPhone } from "@/lib/whatsapp-format";
import { isIgnoredWhatsappPhoneValue } from "@/lib/whatsapp-privacy-filter";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  phone: z.string().optional(),
  conversationId: z.string().optional(),
});

const db = supabase as any;

async function whatsappApi<T>(path: string, options: RequestInit = {}) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Sessao expirada. Entre novamente.");

  const response = await fetch(path, {
    ...options,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? "Operacao WhatsApp falhou.");
  }
  return (await response.json()) as T;
}

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({ meta: [{ title: "Chat WhatsApp - GestaoPro" }] }),
  validateSearch: searchSchema,
  component: Chat,
});

function isNearBottom(element: HTMLDivElement) {
  return element.scrollHeight - element.scrollTop - element.clientHeight < 120;
}

function Chat() {
  const qc = useQueryClient();
  const { phone, conversationId } = Route.useSearch();
  const [activeId, setActiveId] = useState<string | null>(conversationId ?? null);
  const [mobileMode, setMobileMode] = useState<"list" | "conversation">(
    conversationId || phone ? "conversation" : "list",
  );
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [hasNewMessagesWhileReading, setHasNewMessagesWhileReading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const shouldStickToBottomRef = useRef(true);
  const previousMessageCountRef = useRef(0);

  const { data: role = "Colaborador" } = useQuery({
    queryKey: ["current-user-role"],
    queryFn: getCurrentUserRole,
  });

  const { data: sessionState, refetch: refetchSession } = useQuery({
    queryKey: ["whatsapp-session"],
    queryFn: () =>
      whatsappApi<{
        session?: { status: string; last_error?: string | null; updated_at?: string | null } | null;
        latestAttempt?: {
          qr_payload?: string | null;
          pairing_code?: string | null;
          expires_at?: string | null;
        } | null;
      }>("/api/whatsapp/session", { method: "GET" }),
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
      return ((data ?? []) as WhatsappConversation[]).filter(
        (conversation) =>
          !isIgnoredWhatsappPhoneValue(conversation.phone) &&
          !isIgnoredWhatsappPhoneValue(conversation.normalized_phone),
      );
    },
    refetchInterval: 4000,
  });

  function selectConversation(id: string) {
    setActiveId(id);
    setMobileMode("conversation");
    setHasNewMessagesWhileReading(false);
    shouldStickToBottomRef.current = true;
  }

  async function refreshWhatsappState() {
    await refetchSession();
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["conversations"] }),
      qc.invalidateQueries({ queryKey: ["messages", activeId] }),
    ]);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await whatsappApi<{ deleted: number }>("/api/whatsapp/purge-ignored", {
          method: "POST",
          body: "{}",
        });
        if (!cancelled && result.deleted > 0) {
          await qc.invalidateQueries({ queryKey: ["conversations"] });
          await qc.invalidateQueries({ queryKey: ["messages", activeId] });
        }
      } catch {
        // The sync flow will try again; the UI should not block while opening chat.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeId, qc]);

  useEffect(() => {
    if (!conversations) return;
    if (activeId && !conversations.some((conversation) => conversation.id === activeId)) {
      setActiveId(null);
      setMobileMode("list");
      return;
    }
    if (
      conversationId &&
      conversations.some((conversation) => conversation.id === conversationId)
    ) {
      selectConversation(conversationId);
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
        selectConversation(existing.id);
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
          selectConversation(data.id);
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
    shouldStickToBottomRef.current = true;
    setHasNewMessagesWhileReading(false);
    previousMessageCountRef.current = 0;
  }, [activeId]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const count = messages?.length ?? 0;
    const hasNewMessages = count > previousMessageCountRef.current;
    previousMessageCountRef.current = count;

    if (shouldStickToBottomRef.current || !hasNewMessages) {
      requestAnimationFrame(() => {
        element.scrollTo({ top: element.scrollHeight });
      });
      setHasNewMessagesWhileReading(false);
      return;
    }

    if (hasNewMessages) setHasNewMessagesWhileReading(true);
  }, [messages]);

  useEffect(() => {
    if (!connected) return;
    let cancelled = false;
    let running = false;

    const syncRecent = async () => {
      if (running || cancelled) return;
      running = true;
      try {
        await whatsappApi<{ deleted: number }>("/api/whatsapp/purge-ignored", {
          method: "POST",
          body: "{}",
        });
        const result = await whatsappApi<{ imported: number }>("/api/whatsapp/sync", {
          method: "POST",
          body: JSON.stringify({ limit: 500 }),
        });
        if (!cancelled && result.imported > 0) {
          qc.invalidateQueries({ queryKey: ["conversations"] });
          qc.invalidateQueries({ queryKey: ["messages", activeId] });
        }
      } catch {
        // Manual sync shows errors to the user; background sync stays quiet.
      } finally {
        running = false;
      }
    };

    syncRecent();
    const timer = window.setInterval(syncRecent, 20000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [connected, activeId, qc]);

  async function send(input: { body: string; attachment: WhatsappComposerAttachment | null }) {
    if (!active) return;
    setSending(true);
    shouldStickToBottomRef.current = true;
    try {
      await whatsappApi("/api/whatsapp/send", {
        method: "POST",
        body: JSON.stringify({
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
        }),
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

  async function syncHistory() {
    if (!connected) {
      toast.error("Conecte o WhatsApp antes de sincronizar mensagens.");
      return;
    }
    setSyncing(true);
    try {
      await whatsappApi<{ deleted: number }>("/api/whatsapp/purge-ignored", {
        method: "POST",
        body: "{}",
      });
      const result = await whatsappApi<{ imported: number }>("/api/whatsapp/sync", {
        method: "POST",
        body: JSON.stringify({ limit: 500 }),
      });
      toast.success(
        result.imported > 0
          ? `${result.imported} mensagens sincronizadas`
          : "Nenhuma mensagem nova para sincronizar",
      );
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["conversations"] }),
        qc.invalidateQueries({ queryKey: ["messages", activeId] }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nao foi possivel sincronizar");
    } finally {
      setSyncing(false);
    }
  }

  function scrollToBottom() {
    const element = scrollRef.current;
    if (!element) return;
    shouldStickToBottomRef.current = true;
    setHasNewMessagesWhileReading(false);
    element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }

  return (
    <div className="flex h-[calc(100vh-1rem)] min-h-[560px] flex-col gap-3 overflow-hidden p-2 sm:h-[calc(100vh-2rem)] sm:p-4 lg:h-[calc(100vh-3rem)] lg:p-6">
      <WhatsappConnectionPanel state={sessionState} role={role} onChanged={refreshWhatsappState} />

      <div className="grid min-h-0 flex-1 overflow-hidden rounded-lg border bg-background shadow-sm lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside
          className={cn(
            "min-h-0 flex-col border-r bg-background lg:flex",
            mobileMode === "conversation" ? "hidden lg:flex" : "flex",
          )}
        >
          <div className="shrink-0 border-b bg-muted/25 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <MessageSquare className="size-5" />
                  Conversas
                </h2>
                <p className="truncate text-xs text-muted-foreground">
                  Atendimentos WhatsApp da empresa
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                disabled={!connected || syncing}
                onClick={syncHistory}
                aria-label="Sincronizar mensagens"
              >
                <RefreshCw className={cn("size-4", syncing && "animate-spin")} />
              </Button>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Wifi
                className={cn("size-3.5", connected ? "text-emerald-600" : "text-muted-foreground")}
              />
              {connected ? "WhatsApp conectado" : "Leitura disponivel; envio depende da conexao"}
            </div>
          </div>

          <WhatsappConversationList
            conversations={conversations ?? []}
            activeId={activeId}
            onSelect={selectConversation}
          />
        </aside>

        <main
          className={cn(
            "min-h-0 flex-col bg-[#e8efe9]",
            mobileMode === "conversation" ? "flex" : "hidden lg:flex",
          )}
        >
          {active ? (
            <>
              <WhatsappChatHeader
                conversation={active}
                connected={connected}
                onBack={() => setMobileMode("list")}
                onSaveCustomer={() => setCustomerOpen(true)}
                onLinkCustomer={() => setLinkOpen(true)}
                onCreateOrder={() => setNewOrderOpen(true)}
              />

              <div className="relative min-h-0 flex-1">
                <div
                  ref={scrollRef}
                  className="h-full overflow-y-auto"
                  onScroll={(event) => {
                    const element = event.currentTarget;
                    shouldStickToBottomRef.current = isNearBottom(element);
                    if (shouldStickToBottomRef.current) setHasNewMessagesWhileReading(false);
                  }}
                >
                  <WhatsappMessageThread messages={messages ?? []} />
                </div>
                {hasNewMessagesWhileReading && (
                  <Button
                    type="button"
                    size="sm"
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-emerald-600 shadow-lg hover:bg-emerald-700"
                    onClick={scrollToBottom}
                  >
                    Novas mensagens
                  </Button>
                )}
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
            <div className="grid flex-1 place-items-center bg-background p-6 text-center text-muted-foreground">
              <div>
                <MessageSquare className="mx-auto mb-3 size-12 opacity-30" />
                <p className="font-medium text-foreground">Selecione uma conversa</p>
                <p className="mt-1 text-sm">
                  Escolha um atendimento na lista para visualizar o historico.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

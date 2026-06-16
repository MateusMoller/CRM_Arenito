import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Plus, MessageSquare, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { NewOrderDialog } from "@/components/NewOrderDialog";
import { sendWhatsappMessage } from "@/lib/whatsapp.functions";

const searchSchema = z.object({ phone: z.string().optional() });

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({ meta: [{ title: "Chat - GestãoPro" }] }),
  validateSearch: searchSchema,
  component: Chat,
});

function Chat() {
  const qc = useQueryClient();
  const { phone } = Route.useSearch();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: conversations } = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*, customer:customers(id,name)")
        .order("last_message_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    refetchInterval: 4000,
  });

  // Auto-open conversation from ?phone= or first one
  useEffect(() => {
    if (!conversations) return;
    if (phone) {
      const c = conversations.find((x) => x.phone === phone);
      if (c) {
        setActiveId(c.id);
        return;
      }
      // Create on the fly
      (async () => {
        const { data: cust } = await supabase
          .from("customers")
          .select("id")
          .eq("phone", phone)
          .maybeSingle();
        const { data } = await supabase
          .from("conversations")
          .insert({ phone, customer_id: cust?.id ?? null })
          .select()
          .single();
        if (data) {
          setActiveId(data.id);
          qc.invalidateQueries({ queryKey: ["conversations"] });
        }
      })();
    } else if (!activeId && conversations[0]) {
      setActiveId(conversations[0].id);
    }
  }, [phone, conversations, activeId, qc]);

  const active = conversations?.find((c) => c.id === activeId);

  const { data: messages } = useQuery({
    queryKey: ["messages", activeId],
    queryFn: async () => {
      if (!activeId) return [];
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", activeId)
        .order("created_at");
      return data ?? [];
    },
    enabled: !!activeId,
    refetchInterval: 3000,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function send() {
    if (!active || !text.trim()) return;
    const body = text.trim();
    setText("");
    // Optimistic insert
    await supabase.from("messages").insert({
      conversation_id: active.id,
      direction: "out",
      body,
    });
    await supabase
      .from("conversations")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", active.id);
    qc.invalidateQueries({ queryKey: ["messages", active.id] });

    try {
      await sendWhatsappMessage({ data: { phone: active.phone, body } });
    } catch (e) {
      toast.error(
        "Não foi possível enviar via WhatsApp: " + (e instanceof Error ? e.message : "erro"),
      );
    }
  }

  return (
    <div className="h-screen flex">
      <div className="w-72 border-r bg-muted/30 flex flex-col">
        <div className="p-4 border-b">
          <h2 className="font-semibold flex items-center gap-2">
            <MessageSquare className="size-4" /> Conversas
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {(conversations ?? []).map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={`w-full text-left px-4 py-3 border-b hover:bg-muted ${activeId === c.id ? "bg-muted" : ""}`}
            >
              <p className="font-medium text-sm">{c.customer?.name ?? c.phone}</p>
              <p className="text-xs text-muted-foreground">{c.phone}</p>
            </button>
          ))}
          {conversations?.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">
              Nenhuma conversa. Abra um cliente e clique em "Abrir chat".
            </p>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {active ? (
          <>
            <div className="border-b p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold">{active.customer?.name ?? active.phone}</p>
                <p className="text-xs text-muted-foreground">{active.phone}</p>
              </div>
              {active.customer && (
                <Button onClick={() => setNewOrderOpen(true)}>
                  <ShoppingCart className="size-4 mr-1" /> Criar pedido
                </Button>
              )}
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2 bg-background">
              {(messages ?? []).map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.direction === "out" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-md px-3 py-2 rounded-lg text-sm ${m.direction === "out" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                  >
                    {m.body}
                    <div className={`text-[10px] mt-1 opacity-70`}>
                      {new Date(m.created_at).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              ))}
              {messages?.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-8">
                  Sem mensagens ainda.
                </p>
              )}
            </div>
            <div className="border-t p-3 flex gap-2">
              <Input
                placeholder="Mensagem..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
              />
              <Button onClick={send}>
                <Send className="size-4" />
              </Button>
            </div>
            <NewOrderDialog
              open={newOrderOpen}
              onOpenChange={setNewOrderOpen}
              customerId={active.customer?.id ?? null}
              onCreated={() =>
                toast.success("Pedido criado para " + (active.customer?.name ?? active.phone))
              }
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="size-12 mx-auto mb-2 opacity-30" />
              <p>Selecione uma conversa</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// suppress unused
void Plus;

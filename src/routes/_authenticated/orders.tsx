import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, ChevronLeft, ChevronRight, X, Check } from "lucide-react";
import {
  KANBAN_COLUMNS,
  STATUS_LABELS,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/lib/order-status";
import { NewOrderDialog } from "@/components/NewOrderDialog";
import { OrderTraceDialog } from "@/components/OrderTraceDialog";
import { formatPaymentStatus } from "@/lib/payment";
import { toast } from "sonner";

type OrderCardItem = {
  production_reservations?: Array<{
    status: string;
    production_order?: { id: string } | null;
  }>;
};

export const Route = createFileRoute("/_authenticated/orders")({
  head: () => ({ meta: [{ title: "Pedidos - GestãoPro" }] }),
  component: OrdersBoard,
});

function OrdersBoard() {
  const qc = useQueryClient();
  const [newOpen, setNewOpen] = useState(false);
  const [traceOrderId, setTraceOrderId] = useState<string | null>(null);

  const { data: orders } = useQuery({
    queryKey: ["orders-board"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "*, customer:customers(name, phone), order_items(id, quantity, product:products(name), production_reservations(quantity, allocated_qty, pending_qty, status, production_order:production_orders(id, stage, status)))",
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    refetchInterval: 5000,
  });

  async function changeStatus(id: string, status: OrderStatus) {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["orders-board"] });
  }

  function moveStatus(current: OrderStatus, dir: 1 | -1): OrderStatus | null {
    const i = KANBAN_COLUMNS.indexOf(current);
    if (i < 0) return null;
    const next = i + dir;
    if (next < 0 || next >= KANBAN_COLUMNS.length) return null;
    return KANBAN_COLUMNS[next];
  }

  return (
    <div className="p-8 space-y-6 h-screen flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Pedidos</h1>
          <p className="text-muted-foreground">Acompanhamento por status</p>
        </div>
        <Button onClick={() => setNewOpen(true)}>
          <Plus className="size-4 mr-1" /> Novo pedido
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4 flex-1 overflow-hidden">
        {KANBAN_COLUMNS.map((col) => {
          const cards = (orders ?? []).filter((o) => o.status === col);
          return (
            <div key={col} className="flex flex-col bg-muted/40 rounded-lg p-3 overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
                  {STATUS_LABELS[col]}
                </h3>
                <span className="text-xs bg-background px-2 py-0.5 rounded-full">
                  {cards.length}
                </span>
              </div>
              <div className="space-y-2 overflow-y-auto flex-1">
                {cards.map((o) => {
                  const prev = moveStatus(o.status as OrderStatus, -1);
                  const next = moveStatus(o.status as OrderStatus, 1);
                  return (
                    <Card
                      key={o.id}
                      role="button"
                      tabIndex={0}
                      className="cursor-pointer space-y-2 p-3 transition hover:border-primary/50 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      onClick={() => setTraceOrderId(o.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setTraceOrderId(o.id);
                        }
                      }}
                    >
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>#{o.id.slice(0, 6)}</span>
                        <span>R$ {Number(o.total).toFixed(2)}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <span
                          className={
                            o.payment_paid
                              ? "rounded-full bg-success/20 px-2 py-0.5 text-[11px] text-success-foreground"
                              : "rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                          }
                        >
                          {formatPaymentStatus(o.payment_paid)}
                        </span>
                        {o.payment_method && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                            {o.payment_method}
                          </span>
                        )}
                        {(o.freight_amount === null || !o.freight_location?.trim()) && (
                          <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] text-warning">
                            Frete pendente
                          </span>
                        )}
                      </div>
                      <p className="font-medium text-sm">{o.customer?.name ?? "—"}</p>
                      <ul className="text-xs text-muted-foreground">
                        {o.order_items
                          ?.slice(0, 3)
                          .map(
                            (
                              it: { quantity: number; product: { name: string } | null },
                              i: number,
                            ) => (
                              <li key={i}>
                                {it.quantity}× {it.product?.name}
                              </li>
                            ),
                          )}
                        {(o.order_items?.length ?? 0) > 3 && (
                          <li>+{o.order_items.length - 3} itens</li>
                        )}
                      </ul>
                      <div className="space-y-0.5 text-[11px]">
                        {o.order_items?.slice(0, 2).map((it: OrderCardItem, index: number) => {
                          const reservation = it.production_reservations?.[0];
                          return reservation ? (
                            <p key={index} className="text-primary">
                              Producao #{reservation.production_order?.id?.slice(0, 6)} -{" "}
                              {reservation.status}
                            </p>
                          ) : (
                            <p key={index} className="text-warning">
                              Item pendente de producao/reserva
                            </p>
                          );
                        })}
                      </div>
                      <div className="flex gap-1 pt-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={!prev}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (prev) void changeStatus(o.id, prev);
                          }}
                        >
                          <ChevronLeft className="size-3" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={!next}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (next) void changeStatus(o.id, next);
                          }}
                        >
                          <ChevronRight className="size-3" />
                        </Button>
                        {o.status === "pronto" && (
                          <Button
                            size="sm"
                            className="flex-1 h-7"
                            disabled={
                              !o.payment_paid ||
                              o.freight_amount === null ||
                              !o.freight_location?.trim()
                            }
                            title={
                              !o.payment_paid
                                ? "Confirme o pagamento antes de concluir"
                                : o.freight_amount === null || !o.freight_location?.trim()
                                ? "Informe o valor e o local do frete antes de concluir"
                                : "Concluir entrega"
                            }
                            onClick={(event) => {
                              event.stopPropagation();
                              void changeStatus(o.id, "entregue");
                            }}
                          >
                            <Check className="size-3 mr-1" /> Entregar
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-destructive"
                          onClick={(event) => {
                            event.stopPropagation();
                            void changeStatus(o.id, "cancelado");
                          }}
                        >
                          <X className="size-3" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Card className="p-3">
        <div className="flex gap-4 text-sm text-muted-foreground">
          {(["entregue", "cancelado"] as OrderStatus[]).map((s) => {
            const count = (orders ?? []).filter((o) => o.status === s).length;
            return (
              <span key={s}>
                {STATUS_LABELS[s]}: <strong className="text-foreground">{count}</strong>
              </span>
            );
          })}
          <span className="ml-auto">Total: {orders?.length ?? 0}</span>
        </div>
      </Card>

      <NewOrderDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreated={() => qc.invalidateQueries({ queryKey: ["orders-board"] })}
      />
      <OrderTraceDialog
        open={!!traceOrderId}
        orderId={traceOrderId}
        onOpenChange={(open) => !open && setTraceOrderId(null)}
      />
    </div>
  );
}

// suppress unused
void ORDER_STATUSES;

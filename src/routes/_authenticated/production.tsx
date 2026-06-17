/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Factory, Plus, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { ProductionCompletionDialog } from "@/components/ProductionCompletionDialog";
import { ProductionOrderDetails } from "@/components/ProductionOrderDetails";
import { ProductionOrderDialog } from "@/components/ProductionOrderDialog";
import { ProductionTraceDialog } from "@/components/ProductionTraceDialog";
import { OrderTraceDialog } from "@/components/OrderTraceDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import {
  PRODUCTION_STAGE_LABELS,
  PRODUCTION_STAGES,
  nextProductionStage,
  type ProductionStage,
} from "@/lib/production-status";
import { calculateExpectedSurplus, updateProductionStage } from "@/lib/production";
import {
  canCompleteProductionOrder,
  canCreateProductionOrder,
  canMoveProductionStage,
  getCurrentUserRole,
} from "@/lib/roles";

const db = supabase as any;

export const Route = createFileRoute("/_authenticated/production")({
  head: () => ({ meta: [{ title: "Producao - GestaoPro" }] }),
  component: ProductionBoard,
});

function ProductionBoard() {
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [completionOrder, setCompletionOrder] = useState<any | null>(null);
  const [traceProductionOrderId, setTraceProductionOrderId] = useState<string | null>(null);
  const [traceOrderId, setTraceOrderId] = useState<string | null>(null);
  const { data: role = "Colaborador" } = useQuery({
    queryKey: ["current-user-role"],
    queryFn: getCurrentUserRole,
  });
  const canCreate = canCreateProductionOrder(role);
  const canComplete = canCompleteProductionOrder(role);
  const canMove = canMoveProductionStage(role);

  const { data, isLoading } = useQuery({
    queryKey: ["production-board"],
    queryFn: async () => {
      const [ordersResult, productsResult, orderItemsResult] = await Promise.all([
        db
          .from("production_orders")
          .select(
            "*, product:products(id,name), reservations:production_reservations(id, quantity, allocated_qty, pending_qty, status, order_item:order_items(id, quantity, product_id, order:orders(id, created_at, status, customer:customers(name))))",
          )
          .order("created_at", { ascending: false }),
        supabase.from("products").select("id,name,active").order("name"),
        supabase
          .from("order_items")
          .select(
            "id, quantity, product_id, order:orders(id, created_at, status, customer:customers(name))",
          )
          .not("order.status", "in", "(entregue,cancelado)")
          .order("created_at", { ascending: true }),
      ]);

      if (ordersResult.error) throw ordersResult.error;
      if (productsResult.error) throw productsResult.error;
      if (orderItemsResult.error) throw orderItemsResult.error;

      return {
        orders: ordersResult.data ?? [],
        products: productsResult.data ?? [],
        orderItems: orderItemsResult.data ?? [],
      };
    },
    refetchInterval: 5000,
  });

  const activeOrders = useMemo(
    () => (data?.orders ?? []).filter((order: any) => order.status !== "cancelled"),
    [data?.orders],
  );

  async function move(order: any, dir: 1 | -1) {
    const next = nextProductionStage(order.stage as ProductionStage, dir);
    if (!next) return;
    try {
      await updateProductionStage(order.id, next);
      await qc.invalidateQueries({ queryKey: ["production-board"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao mover producao");
    }
  }

  return (
    <div className="flex min-h-screen flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Producao</h1>
          <p className="text-sm text-muted-foreground">
            Ordens de producao separadas dos pedidos dos clientes
          </p>
        </div>
        {canCreate && (
          <Button className="h-11 w-full sm:w-auto" onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 size-4" />
            Nova ordem
          </Button>
        )}
      </div>

      {isLoading && <Card className="h-40 animate-pulse bg-muted" />}

      {!isLoading && (
        <div className="grid flex-1 gap-4 xl:grid-cols-4">
          {PRODUCTION_STAGES.map((stage) => {
            const cards = activeOrders.filter((order: any) => order.stage === stage);
            return (
              <section key={stage} className="flex min-h-80 flex-col rounded-lg bg-muted/40 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    {PRODUCTION_STAGE_LABELS[stage]}
                  </h2>
                  <Badge variant="secondary">{cards.length}</Badge>
                </div>

                <div className="space-y-3">
                  {cards.map((order: any) => {
                    const reservedQty = (order.reservations ?? []).reduce(
                      (sum: number, reservation: any) =>
                        ["reserved", "ready_for_delivery", "partially_fulfilled"].includes(
                          reservation.status,
                        )
                          ? sum + reservation.quantity
                          : sum,
                      0,
                    );
                    const expectedSurplus = calculateExpectedSurplus(
                      order.planned_qty,
                      reservedQty,
                    );
                    return (
                      <Card
                        key={order.id}
                        role="button"
                        tabIndex={0}
                        className="cursor-pointer space-y-3 p-3 transition hover:border-primary/50 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        onClick={() => setTraceProductionOrderId(order.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setTraceProductionOrderId(order.id);
                          }
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {order.product?.name ?? "Produto"}
                            </p>
                            <p className="text-xs text-muted-foreground">#{order.id.slice(0, 8)}</p>
                          </div>
                          <Factory className="size-4 shrink-0 text-muted-foreground" />
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                          <div className="rounded-md bg-background p-2">
                            <p className="text-muted-foreground">Planejado</p>
                            <p className="font-semibold">{order.planned_qty}</p>
                          </div>
                          <div className="rounded-md bg-background p-2">
                            <p className="text-muted-foreground">Reservado</p>
                            <p className="font-semibold">{reservedQty}</p>
                          </div>
                          <div className="rounded-md bg-background p-2">
                            <p className="text-muted-foreground">Excedente</p>
                            <p className="font-semibold">{expectedSurplus}</p>
                          </div>
                        </div>

                        <ProductionOrderDetails
                          reservations={order.reservations ?? []}
                          onOrderSelect={setTraceOrderId}
                        />

                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={
                              !canMove ||
                              !nextProductionStage(order.stage, -1) ||
                              order.status === "completed"
                            }
                            onClick={(event) => {
                              event.stopPropagation();
                              void move(order, -1);
                            }}
                          >
                            <ChevronLeft className="size-3" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={
                              !canMove ||
                              !nextProductionStage(order.stage, 1) ||
                              order.status === "completed"
                            }
                            onClick={(event) => {
                              event.stopPropagation();
                              void move(order, 1);
                            }}
                          >
                            <ChevronRight className="size-3" />
                          </Button>
                          {canComplete && order.status !== "completed" && (
                            <Button
                              size="sm"
                              className="h-8 flex-1"
                              onClick={(event) => {
                                event.stopPropagation();
                                setCompletionOrder({ ...order, reserved_qty: reservedQty });
                              }}
                            >
                              <CheckCircle2 className="mr-1 size-3" />
                              Concluir
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <ProductionOrderDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        products={data?.products ?? []}
        orderItems={data?.orderItems ?? []}
        onCreated={() => qc.invalidateQueries({ queryKey: ["production-board"] })}
      />
      <ProductionCompletionDialog
        open={!!completionOrder}
        onOpenChange={(open) => !open && setCompletionOrder(null)}
        productionOrder={completionOrder}
        onCompleted={() => qc.invalidateQueries({ queryKey: ["production-board"] })}
      />
      <ProductionTraceDialog
        open={!!traceProductionOrderId}
        productionOrderId={traceProductionOrderId}
        onOpenChange={(open) => !open && setTraceProductionOrderId(null)}
        onOrderSelect={(orderId) => {
          setTraceProductionOrderId(null);
          setTraceOrderId(orderId);
        }}
      />
      <OrderTraceDialog
        open={!!traceOrderId}
        orderId={traceOrderId}
        onOpenChange={(open) => !open && setTraceOrderId(null)}
      />
    </div>
  );
}

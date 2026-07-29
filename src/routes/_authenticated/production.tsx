/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Factory,
  PackageOpen,
  Pencil,
  Plus,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import { ProductionCompletionDialog } from "@/components/ProductionCompletionDialog";
import { ProductionOrderDetails } from "@/components/ProductionOrderDetails";
import {
  ProductionOrderDialog,
  type EditableProductionOrder,
} from "@/components/ProductionOrderDialog";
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
import { printProductionOrder } from "@/lib/production-print";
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
  const [editingOrder, setEditingOrder] = useState<EditableProductionOrder | null>(null);
  const [initialOrderItem, setInitialOrderItem] = useState<any | null>(null);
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
            "*, product:products(id,name,image_path), reservations:production_reservations(id, production_order_id, order_item_id, quantity, allocated_qty, pending_qty, status, order_item:order_items(id, quantity, product_id, order:orders(id, created_at, status, customer:customers(name))))",
          )
          .order("created_at", { ascending: false }),
        supabase.from("products").select("id,name,active").order("name"),
        supabase
          .from("order_items")
          .select(
            "id, quantity, product_id, production_required_qty, production_reservations(production_order_id, quantity, status), order:orders(id, created_at, status, customer:customers(name))",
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
        orderItems: (orderItemsResult.data ?? []).map((item: any) => {
          const assignedQty = (item.production_reservations ?? [])
            .filter((reservation: any) => !["released", "cancelled"].includes(reservation.status))
            .reduce((sum: number, reservation: any) => sum + reservation.quantity, 0);
          return {
            ...item,
            available_production_qty: Math.max(
              0,
              Number(item.production_required_qty ?? 0) - assignedQty,
            ),
          };
        }),
      };
    },
    refetchInterval: 5000,
  });

  const activeOrders = useMemo(
    () => (data?.orders ?? []).filter((order: any) => order.status !== "cancelled"),
    [data?.orders],
  );
  const planningNeeds = useMemo(
    () =>
      (data?.orderItems ?? []).filter(
        (item: any) => Number(item.available_production_qty ?? 0) > 0,
      ),
    [data?.orderItems],
  );

  function openNewOrder() {
    setEditingOrder(null);
    setInitialOrderItem(null);
    setDialogOpen(true);
  }

  function openNeed(item: any) {
    setEditingOrder(null);
    setInitialOrderItem(item);
    setDialogOpen(true);
  }

  function openEdit(order: any) {
    setInitialOrderItem(null);
    setEditingOrder({
      id: order.id,
      product_id: order.product_id,
      planned_qty: order.planned_qty,
      due_date: order.due_date,
      notes: order.notes,
      reservations: (order.reservations ?? []).map((reservation: any) => ({
        order_item_id: reservation.order_item_id,
        quantity: reservation.quantity,
      })),
    });
    setDialogOpen(true);
  }

  async function printOrder(order: any) {
    try {
      await printProductionOrder(order);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao imprimir ordem");
    }
  }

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
          <Button className="h-11 w-full sm:w-auto" onClick={openNewOrder}>
            <Plus className="mr-2 size-4" />
            Nova ordem
          </Button>
        )}
      </div>

      {isLoading && <Card className="h-40 animate-pulse bg-muted" />}

      {!isLoading && (
        <>
          {planningNeeds.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="size-4 text-muted-foreground" />
                <div>
                  <h2 className="text-sm font-semibold">Necessidades aguardando planejamento</h2>
                  <p className="text-xs text-muted-foreground">
                    Clique para definir a OP ou agrupe pedidos do mesmo produto no planejador.
                  </p>
                </div>
                <Badge className="ml-auto" variant="secondary">
                  {planningNeeds.length}
                </Badge>
              </div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {planningNeeds.map((item: any) => (
                  <Card
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    className="cursor-pointer border-l-4 border-l-amber-500 p-4 transition hover:border-primary/50 hover:shadow-sm"
                    onClick={() => openNeed(item)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") openNeed(item);
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {(data?.products ?? []).find(
                            (product: any) => product.id === item.product_id,
                          )?.name ?? "Produto"}
                        </p>
                        <p className="mt-1 truncate text-sm text-muted-foreground">
                          {item.order?.customer?.name ?? "Cliente"} · Pedido #
                          {item.order?.id.slice(0, 8)}
                        </p>
                      </div>
                      <span className="shrink-0 text-right">
                        <span className="block text-xl font-semibold tabular-nums">
                          {item.available_production_qty}
                        </span>
                        <span className="block text-xs text-muted-foreground">a produzir</span>
                      </span>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}
          <div className="grid flex-1 gap-4 xl:grid-cols-4">
          {PRODUCTION_STAGES.map((stage) => {
            const cards = activeOrders.filter((order: any) => order.stage === stage);
            return (
              <section
                key={stage}
                className="flex min-h-80 flex-col rounded-lg border bg-muted/25 p-3"
              >
                <div className="mb-3 flex min-h-8 items-center justify-between border-b pb-3">
                  <h2 className="text-sm font-semibold">
                    {PRODUCTION_STAGE_LABELS[stage]}
                  </h2>
                  <Badge variant="secondary">{cards.length}</Badge>
                </div>

                <div className="space-y-3">
                  {cards.length === 0 && (
                    <div className="grid min-h-32 place-items-center rounded-md border border-dashed bg-background/40 px-4 text-center">
                      <div>
                        <PackageOpen className="mx-auto mb-2 size-5 text-muted-foreground" />
                        <p className="text-xs text-muted-foreground">Nenhuma OP nesta etapa</p>
                      </div>
                    </div>
                  )}
                  {cards.map((order: any) => {
                    const reservedQty = (order.reservations ?? []).reduce(
                      (sum: number, reservation: any) =>
                        ["released", "cancelled"].includes(reservation.status)
                          ? sum
                          : sum + reservation.quantity,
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
                        className="cursor-pointer overflow-hidden p-0 transition hover:border-primary/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() =>
                          order.stage === "planejado" && canCreate
                            ? openEdit(order)
                            : setTraceProductionOrderId(order.id)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            if (order.stage === "planejado" && canCreate) {
                              openEdit(order);
                            } else {
                              setTraceProductionOrderId(order.id);
                            }
                          }
                        }}
                      >
                        <div className="space-y-3 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="mb-1 text-xs font-semibold text-primary">
                                OP #{String(order.op_number).padStart(4, "0")}
                              </p>
                              <p className="truncate text-base font-semibold">
                                {order.product?.name ?? "Produto"}
                              </p>
                            </div>
                            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                              <Factory className="size-4" />
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <CalendarDays className="size-3.5" />
                            <span>
                              {order.due_date
                                ? `Previsão ${new Intl.DateTimeFormat("pt-BR", {
                                    timeZone: "UTC",
                                  }).format(new Date(`${order.due_date}T12:00:00Z`))}`
                                : "Prazo não definido"}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 divide-x rounded-md border bg-muted/20 text-center">
                            <div className="px-2 py-2.5">
                              <p className="text-lg font-semibold tabular-nums">
                                {order.planned_qty}
                              </p>
                              <p className="text-xs text-muted-foreground">Produzir</p>
                            </div>
                            <div className="px-2 py-2.5">
                              <p className="text-lg font-semibold tabular-nums">{reservedQty}</p>
                              <p className="text-xs text-muted-foreground">Pedidos</p>
                            </div>
                            <div className="px-2 py-2.5">
                              <p className="text-lg font-semibold tabular-nums">
                                {expectedSurplus}
                              </p>
                              <p className="text-xs text-muted-foreground">Estoque</p>
                            </div>
                          </div>

                          <ProductionOrderDetails
                            reservations={order.reservations ?? []}
                            onOrderSelect={setTraceOrderId}
                          />
                        </div>

                        <div className="flex items-center gap-1 border-t bg-muted/20 px-2 py-2">
                          {order.stage === "planejado" && canCreate && (
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Editar planejamento"
                              title="Editar planejamento"
                              onClick={(event) => {
                                event.stopPropagation();
                                openEdit(order);
                              }}
                            >
                              <Pencil className="size-4" />
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Imprimir ordem de produção"
                            title="Imprimir ordem de producao"
                            onClick={(event) => {
                              event.stopPropagation();
                              void printOrder(order);
                            }}
                          >
                            <Printer className="size-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Voltar etapa"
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
                            <ChevronLeft className="size-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Avançar etapa"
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
                            <ChevronRight className="size-4" />
                          </Button>
                          {canComplete && order.status !== "completed" && (
                            <Button
                              size="sm"
                              className="ml-auto h-9"
                              onClick={(event) => {
                                event.stopPropagation();
                                setCompletionOrder({ ...order, reserved_qty: reservedQty });
                              }}
                            >
                              <CheckCircle2 className="mr-1.5 size-4" />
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
        </>
      )}

      <ProductionOrderDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        products={data?.products ?? []}
        orderItems={data?.orderItems ?? []}
        editingOrder={editingOrder}
        initialOrderItem={initialOrderItem}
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

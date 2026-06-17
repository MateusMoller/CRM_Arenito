import { useQuery } from "@tanstack/react-query";
import { Activity, Boxes, CheckCircle2, Factory, PackageCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { STATUS_LABELS, type OrderStatus } from "@/lib/order-status";
import {
  PRODUCTION_STAGE_LABELS,
  PRODUCTION_STATUS_LABELS,
  type ProductionStage,
  type ProductionStatus,
} from "@/lib/production-status";

type ProductionReservationStatus =
  | "reserved"
  | "ready_for_delivery"
  | "partially_fulfilled"
  | "fulfilled"
  | "released"
  | "cancelled";

type TraceReservation = {
  id: string;
  quantity: number;
  allocated_qty: number;
  pending_qty: number;
  status: ProductionReservationStatus;
  production_order: {
    id: string;
    planned_qty: number;
    produced_qty: number | null;
    surplus_qty: number;
    stage: ProductionStage;
    status: ProductionStatus;
  } | null;
};

type TraceItem = {
  id: string;
  quantity: number;
  unit_price: number;
  product: {
    name: string;
    stock_qty: number;
    reserved_qty: number;
  } | null;
  production_reservations?: TraceReservation[];
};

type TraceOrder = {
  id: string;
  created_at: string;
  notes: string | null;
  status: OrderStatus;
  total: number;
  customer: {
    name: string | null;
    phone: string | null;
  } | null;
  order_items?: TraceItem[];
};

const RESERVATION_LABELS: Record<ProductionReservationStatus, string> = {
  reserved: "Reservado para producao",
  ready_for_delivery: "Pronto para entrega",
  partially_fulfilled: "Parcialmente pronto",
  fulfilled: "Atendido",
  released: "Liberado",
  cancelled: "Cancelado",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function getItemQuantities(item: TraceItem) {
  const productionReservations = item.production_reservations ?? [];
  const productionQty = productionReservations
    .filter((reservation) => !["released", "cancelled"].includes(reservation.status))
    .reduce((sum, reservation) => sum + reservation.quantity, 0);
  const readyQty = productionReservations
    .filter((reservation) =>
      ["ready_for_delivery", "partially_fulfilled", "fulfilled"].includes(reservation.status),
    )
    .reduce((sum, reservation) => sum + reservation.allocated_qty, 0);
  const pendingQty = productionReservations
    .filter((reservation) => !["released", "cancelled", "fulfilled"].includes(reservation.status))
    .reduce((sum, reservation) => sum + reservation.pending_qty, 0);
  const stockReservedQty = Math.max(0, item.quantity - productionQty);

  return { stockReservedQty, productionQty, readyQty, pendingQty };
}

function getGeneralStatus(order: TraceOrder | undefined) {
  if (!order) return "Carregando";
  if (order.status === "entregue" || order.status === "cancelado") {
    return STATUS_LABELS[order.status];
  }

  const items = order.order_items ?? [];
  const hasProduction = items.some((item) => (item.production_reservations?.length ?? 0) > 0);
  const hasPendingProduction = items.some((item) => getItemQuantities(item).pendingQty > 0);
  const allReady =
    items.length > 0 && items.every((item) => getItemQuantities(item).pendingQty === 0);

  if (hasPendingProduction) return "Aguardando producao";
  if (hasProduction && allReady) return "Producao pronta para entrega";
  if (!hasProduction) return "Reservado em estoque";
  return "Em acompanhamento";
}

export function OrderTraceDialog({
  orderId,
  open,
  onOpenChange,
}: {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: order, isLoading } = useQuery({
    queryKey: ["order-trace", orderId],
    enabled: open && !!orderId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, created_at, notes, status, total, customer:customers(name, phone), order_items(id, quantity, unit_price, product:products(name, stock_qty, reserved_qty), production_reservations(id, quantity, allocated_qty, pending_qty, status, production_order:production_orders(id, planned_qty, produced_qty, surplus_qty, stage, status)))",
        )
        .eq("id", orderId!)
        .single();
      if (error) throw error;
      return data as TraceOrder;
    },
  });

  const items = order?.order_items ?? [];
  const stockReservedTotal = items.reduce(
    (sum, item) => sum + getItemQuantities(item).stockReservedQty,
    0,
  );
  const productionTotal = items.reduce(
    (sum, item) => sum + getItemQuantities(item).productionQty,
    0,
  );
  const readyTotal = items.reduce((sum, item) => sum + getItemQuantities(item).readyQty, 0);
  const pendingTotal = items.reduce((sum, item) => sum + getItemQuantities(item).pendingQty, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Rastreio do pedido</DialogTitle>
        </DialogHeader>

        {isLoading && <Card className="h-40 animate-pulse bg-muted" />}

        {!isLoading && order && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
              <Card className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{getGeneralStatus(order)}</Badge>
                  <Badge variant="secondary">{STATUS_LABELS[order.status]}</Badge>
                </div>
                <div>
                  <p className="text-lg font-semibold">
                    {order.customer?.name ?? "Cliente nao informado"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Pedido #{order.id.slice(0, 8)} criado em {formatDate(order.created_at)}
                  </p>
                  {order.customer?.phone && (
                    <p className="text-sm text-muted-foreground">{order.customer.phone}</p>
                  )}
                </div>
                <p className="text-sm font-medium">{formatCurrency(Number(order.total))}</p>
              </Card>

              <div className="grid grid-cols-2 gap-2">
                <Card className="p-3">
                  <Boxes className="mb-2 size-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Reservado estoque</p>
                  <p className="text-xl font-semibold">{stockReservedTotal}</p>
                </Card>
                <Card className="p-3">
                  <Factory className="mb-2 size-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Em producao</p>
                  <p className="text-xl font-semibold">{productionTotal}</p>
                </Card>
                <Card className="p-3">
                  <PackageCheck className="mb-2 size-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Pronto</p>
                  <p className="text-xl font-semibold">{readyTotal}</p>
                </Card>
                <Card className="p-3">
                  <Activity className="mb-2 size-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Pendente</p>
                  <p className="text-xl font-semibold">{pendingTotal}</p>
                </Card>
              </div>
            </div>

            <div className="space-y-3">
              {items.map((item) => {
                const quantities = getItemQuantities(item);
                return (
                  <Card key={item.id} className="space-y-3 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-medium">{item.product?.name ?? "Produto"}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} un. x {formatCurrency(Number(item.unit_price))}
                        </p>
                      </div>
                      <Badge variant={quantities.pendingQty > 0 ? "outline" : "secondary"}>
                        {quantities.pendingQty > 0
                          ? "Com pendencia"
                          : "Pronto para etapa comercial"}
                      </Badge>
                    </div>

                    <div className="grid gap-2 text-sm sm:grid-cols-4">
                      <span>Estoque: {quantities.stockReservedQty}</span>
                      <span>Producao: {quantities.productionQty}</span>
                      <span>Pronto: {quantities.readyQty}</span>
                      <span>Pendente: {quantities.pendingQty}</span>
                    </div>

                    {(item.production_reservations?.length ?? 0) === 0 && (
                      <div className="flex items-center gap-2 rounded-md bg-muted/50 p-3 text-sm">
                        <CheckCircle2 className="size-4 text-muted-foreground" />
                        Pedido atendido por reserva de estoque, sem ordem de producao vinculada.
                      </div>
                    )}

                    {(item.production_reservations ?? []).map((reservation) => (
                      <div key={reservation.id} className="rounded-md border p-3 text-sm">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <span className="font-medium">
                            Producao #{reservation.production_order?.id.slice(0, 8)}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="secondary">
                              {RESERVATION_LABELS[reservation.status]}
                            </Badge>
                            {reservation.production_order && (
                              <Badge variant="outline">
                                {
                                  PRODUCTION_STAGE_LABELS[
                                    reservation.production_order.stage as ProductionStage
                                  ]
                                }
                              </Badge>
                            )}
                          </div>
                        </div>
                        {reservation.production_order && (
                          <div className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-4">
                            <span>Planejado: {reservation.production_order.planned_qty}</span>
                            <span>Produzido: {reservation.production_order.produced_qty ?? 0}</span>
                            <span>Excedente: {reservation.production_order.surplus_qty}</span>
                            <span>
                              Status:{" "}
                              {
                                PRODUCTION_STATUS_LABELS[
                                  reservation.production_order.status as ProductionStatus
                                ]
                              }
                            </span>
                          </div>
                        )}
                        <p className="mt-2 text-xs text-muted-foreground">
                          Reservado {reservation.quantity} | pronto {reservation.allocated_qty} |
                          pendente {reservation.pending_qty}
                        </p>
                      </div>
                    ))}
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

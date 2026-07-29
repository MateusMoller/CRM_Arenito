import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Boxes,
  CheckCircle2,
  CreditCard,
  Factory,
  PackageCheck,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { formatPaymentMethod, formatPaymentStatus, PAYMENT_METHODS } from "@/lib/payment";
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
    due_date: string | null;
    op_number: number;
    planned_qty: number;
    produced_qty: number | null;
    surplus_qty: number;
    stage: ProductionStage;
    status: ProductionStatus;
  } | null;
};

type TraceItem = {
  id: string;
  production_required_qty: number;
  quantity: number;
  stock_reserved_qty: number;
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
  freight_amount: number | null;
  freight_location: string | null;
  freight_notes: string | null;
  notes: string | null;
  payment_method: string | null;
  payment_paid: boolean;
  payment_updated_at: string | null;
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

function formatDueDate(value: string | null) {
  if (!value) return "Nao definida";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(
    new Date(`${value}T12:00:00Z`),
  );
}

function getQueryErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String(error.message);
  }
  return "Erro desconhecido";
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
  const reservedProductionPendingQty = productionReservations
    .filter((reservation) => !["released", "cancelled", "fulfilled"].includes(reservation.status))
    .reduce((sum, reservation) => sum + reservation.pending_qty, 0);
  const awaitingPlanningQty = Math.max(0, item.production_required_qty - productionQty);
  const pendingQty = reservedProductionPendingQty + awaitingPlanningQty;
  const stockReservedQty = item.stock_reserved_qty;

  return { awaitingPlanningQty, stockReservedQty, productionQty, readyQty, pendingQty };
}

function getGeneralStatus(order: TraceOrder | undefined) {
  if (!order) return "Carregando";
  if (order.status === "entregue" || order.status === "cancelado") {
    return STATUS_LABELS[order.status];
  }

  const items = order.order_items ?? [];
  const hasProduction = items.some((item) => (item.production_reservations?.length ?? 0) > 0);
  const hasAwaitingPlanning = items.some(
    (item) => getItemQuantities(item).awaitingPlanningQty > 0,
  );
  const hasPendingProduction = items.some((item) => getItemQuantities(item).pendingQty > 0);
  const allReady =
    items.length > 0 && items.every((item) => getItemQuantities(item).pendingQty === 0);

  if (hasAwaitingPlanning) return "Aguardando planejamento";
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
  const qc = useQueryClient();
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentPaid, setPaymentPaid] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [freightAmount, setFreightAmount] = useState("");
  const [freightLocation, setFreightLocation] = useState("");
  const [freightNotes, setFreightNotes] = useState("");
  const [savingFreight, setSavingFreight] = useState(false);

  const {
    data: order,
    error: orderError,
    isLoading,
    refetch: refetchOrder,
  } = useQuery({
    queryKey: ["order-trace", orderId],
    enabled: open && !!orderId,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, created_at, freight_amount, freight_location, freight_notes, notes, payment_method, payment_paid, payment_updated_at, status, total, customer:customers(name, phone), order_items(id, quantity, unit_price, stock_reserved_qty, production_required_qty, product:products(name, stock_qty, reserved_qty))",
        )
        .eq("id", orderId!)
        .single();
      if (error) throw error;

      const orderItems = data.order_items ?? [];
      const itemIds = orderItems.map((item) => item.id);
      let reservations: Array<
        TraceReservation & { order_item_id: string }
      > = [];

      if (itemIds.length > 0) {
        const { data: reservationData, error: reservationError } = await supabase
          .from("production_reservations")
          .select(
            "id, order_item_id, quantity, allocated_qty, pending_qty, status, production_order:production_orders(id, op_number, due_date, planned_qty, produced_qty, surplus_qty, stage, status)",
          )
          .in("order_item_id", itemIds);
        if (reservationError) throw reservationError;
        reservations = (reservationData ?? []) as typeof reservations;
      }

      return {
        ...data,
        order_items: orderItems.map((item) => ({
          ...item,
          production_reservations: reservations.filter(
            (reservation) => reservation.order_item_id === item.id,
          ),
        })),
      } as TraceOrder;
    },
  });

  useEffect(() => {
    if (!order) return;
    setPaymentMethod(order.payment_method ?? "");
    setPaymentPaid(Boolean(order.payment_paid));
    setFreightAmount(order.freight_amount === null ? "" : String(Number(order.freight_amount)));
    setFreightLocation(order.freight_location ?? "");
    setFreightNotes(order.freight_notes ?? "");
  }, [order]);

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
  const paymentDirty =
    Boolean(order) &&
    (paymentMethod !== (order?.payment_method ?? "") || paymentPaid !== Boolean(order?.payment_paid));
  const freightDirty =
    Boolean(order) &&
    (freightAmount !==
      (order?.freight_amount === null ? "" : String(Number(order?.freight_amount))) ||
      freightLocation.trim() !== (order?.freight_location ?? "") ||
      freightNotes.trim() !== (order?.freight_notes ?? ""));

  async function saveFreight() {
    if (!order) return;
    const normalizedFreight = freightAmount.trim()
      ? Number(
          freightAmount.trim().includes(",")
            ? freightAmount.trim().replace(/\./g, "").replace(",", ".")
            : freightAmount.trim(),
        )
      : null;

    if (
      normalizedFreight !== null &&
      (!Number.isFinite(normalizedFreight) || normalizedFreight < 0)
    ) {
      toast.error("Informe um valor de frete valido.");
      return;
    }

    setSavingFreight(true);
    try {
      const { error } = await supabase
        .from("orders")
        .update({
          freight_amount: normalizedFreight,
          freight_location: freightLocation.trim() || null,
          freight_notes: freightNotes.trim() || null,
        })
        .eq("id", order.id);
      if (error) throw error;

      toast.success("Frete atualizado");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["order-trace", order.id] }),
        qc.invalidateQueries({ queryKey: ["orders-board"] }),
        qc.invalidateQueries({ queryKey: ["customer-orders"] }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao atualizar frete");
    } finally {
      setSavingFreight(false);
    }
  }

  async function savePayment() {
    if (!order) return;
    if (paymentPaid && !paymentMethod) {
      toast.error("Informe a forma de pagamento antes de marcar como pago.");
      return;
    }

    setSavingPayment(true);
    try {
      const { error } = await supabase
        .from("orders")
        .update({
          payment_method: paymentMethod || null,
          payment_paid: paymentPaid,
        })
        .eq("id", order.id);
      if (error) throw error;

      toast.success("Pagamento atualizado");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["order-trace", order.id] }),
        qc.invalidateQueries({ queryKey: ["orders-board"] }),
        qc.invalidateQueries({ queryKey: ["customer-orders"] }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao atualizar pagamento");
    } finally {
      setSavingPayment(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Rastreio do pedido</DialogTitle>
        </DialogHeader>

        {isLoading && <Card className="h-40 animate-pulse bg-muted" />}

        {!isLoading && orderError && (
          <Card className="space-y-3 border-destructive/40 p-4">
            <div>
              <p className="font-medium text-destructive">Nao foi possivel carregar o pedido</p>
              <p className="text-sm text-muted-foreground">
                {getQueryErrorMessage(orderError)}
              </p>
            </div>
            <Button variant="outline" onClick={() => void refetchOrder()}>
              Tentar novamente
            </Button>
          </Card>
        )}

        {!isLoading && order && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
              <Card className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{getGeneralStatus(order)}</Badge>
                  <Badge variant="secondary">{STATUS_LABELS[order.status]}</Badge>
                  <Badge variant={order.payment_paid ? "default" : "outline"}>
                    {formatPaymentStatus(order.payment_paid)}
                  </Badge>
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
                <div className="text-sm">
                  {order.freight_amount !== null ? (
                    <>
                      <p className="text-muted-foreground">
                        Frete: {formatCurrency(Number(order.freight_amount))}
                        {order.freight_notes ? ` | ${order.freight_notes}` : ""}
                      </p>
                      {order.freight_location && (
                        <p className="text-muted-foreground">
                          Entrega: {order.freight_location}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-warning">Frete pendente para concluir o pedido</p>
                  )}
                  <p className="font-medium">Total: {formatCurrency(Number(order.total))}</p>
                </div>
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

            <Card className="space-y-4 p-4">
              <div className="flex items-center gap-2">
                <Truck className="size-4 text-muted-foreground" />
                <div>
                  <h3 className="font-semibold">Frete</h3>
                  <p className="text-xs text-muted-foreground">
                    Obrigatorio apenas antes de concluir a entrega. Use R$ 0,00 para retirada.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
                <div className="space-y-2">
                  <Label htmlFor="trace-freight-amount">Valor</Label>
                  <Input
                    id="trace-freight-amount"
                    inputMode="decimal"
                    placeholder="Nao informado"
                    value={freightAmount}
                    onChange={(event) => setFreightAmount(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="trace-freight-location">Local de entrega</Label>
                  <Input
                    id="trace-freight-location"
                    placeholder="Endereco de entrega ou local de retirada"
                    value={freightLocation}
                    onChange={(event) => setFreightLocation(event.target.value)}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="trace-freight-notes">Observacao</Label>
                  <Input
                    id="trace-freight-notes"
                    placeholder="Ex.: entrega urbana ou retirada pelo cliente"
                    value={freightNotes}
                    onChange={(event) => setFreightNotes(event.target.value)}
                  />
                </div>
                <Button
                  className="w-full sm:col-span-2 sm:ml-auto sm:w-auto"
                  onClick={saveFreight}
                  disabled={!freightDirty || savingFreight}
                >
                  {savingFreight ? "Salvando..." : "Salvar frete"}
                </Button>
              </div>
            </Card>

            <Card className="space-y-4 p-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="size-4 text-muted-foreground" />
                  <h3 className="font-semibold">Pagamento</h3>
                </div>
                {order.payment_updated_at && (
                  <p className="text-xs text-muted-foreground">
                    Atualizado em {formatDate(order.payment_updated_at)}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <div className="space-y-2">
                  <Label>Forma de pagamento</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a forma de pagamento" />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((method) => (
                        <SelectItem key={method} value={method}>
                          {method}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex h-10 items-center gap-3 rounded-md border px-3">
                  <Switch checked={paymentPaid} onCheckedChange={setPaymentPaid} />
                  <Label className="whitespace-nowrap">{paymentPaid ? "Pago" : "Nao pago"}</Label>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  {formatPaymentStatus(paymentPaid)} | {formatPaymentMethod(paymentMethod)}
                </p>
                <Button onClick={savePayment} disabled={!paymentDirty || savingPayment}>
                  {savingPayment ? "Salvando..." : "Salvar pagamento"}
                </Button>
              </div>
            </Card>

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

                    {quantities.awaitingPlanningQty > 0 && (
                      <div className="flex items-center gap-2 rounded-md border border-warning/30 bg-warning/10 p-3 text-sm">
                        <Factory className="size-4 text-warning" />
                        Necessidade aguardando planejamento: {quantities.awaitingPlanningQty} un.
                      </div>
                    )}

                    {(item.production_reservations?.length ?? 0) === 0 &&
                      quantities.awaitingPlanningQty === 0 && (
                      <div className="flex items-center gap-2 rounded-md bg-muted/50 p-3 text-sm">
                        <CheckCircle2 className="size-4 text-muted-foreground" />
                        Pedido atendido por reserva de estoque, sem ordem de producao vinculada.
                      </div>
                    )}

                    {(item.production_reservations ?? []).map((reservation) => (
                      <div key={reservation.id} className="rounded-md border p-3 text-sm">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <span className="font-medium">
                            {reservation.production_order
                              ? `OP Nº ${reservation.production_order.op_number}`
                              : "Ordem de producao indisponivel"}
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
                          <div className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-5">
                            <span>Planejado: {reservation.production_order.planned_qty}</span>
                            <span>Produzido: {reservation.production_order.produced_qty ?? 0}</span>
                            <span>Excedente: {reservation.production_order.surplus_qty}</span>
                            <span>
                              Data prevista: {formatDueDate(reservation.production_order.due_date)}
                            </span>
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

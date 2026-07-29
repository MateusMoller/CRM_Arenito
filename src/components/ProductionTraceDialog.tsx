import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  Factory,
  FileText,
  PackageCheck,
  PackagePlus,
  Printer,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { printProductionOrder } from "@/lib/production-print";
import {
  PRODUCTION_STAGE_LABELS,
  PRODUCTION_STATUS_LABELS,
  type ProductionStage,
  type ProductionStatus,
} from "@/lib/production-status";

type ProductionTrace = {
  id: string;
  created_at: string;
  due_date: string | null;
  notes: string | null;
  op_number: number;
  planned_qty: number;
  produced_qty: number | null;
  allocated_customer_qty: number;
  surplus_qty: number;
  stage: ProductionStage;
  status: ProductionStatus;
  product: { name: string; image_path: string | null } | null;
  reservations?: Array<{
    id: string;
    quantity: number;
    allocated_qty: number;
    pending_qty: number;
    status: string;
    order_item: {
      quantity: number;
      order: {
        id: string;
        status: string;
        customer: { name: string | null } | null;
      } | null;
    } | null;
  }>;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ProductionTraceDialog({
  productionOrderId,
  open,
  onOpenChange,
  onOrderSelect,
}: {
  productionOrderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrderSelect?: (orderId: string) => void;
}) {
  const { data: productionOrder, isLoading } = useQuery({
    queryKey: ["production-trace", productionOrderId],
    enabled: open && !!productionOrderId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("production_orders")
        .select(
          "id, created_at, due_date, notes, op_number, planned_qty, produced_qty, allocated_customer_qty, surplus_qty, stage, status, product:products(name, image_path), reservations:production_reservations(id, quantity, allocated_qty, pending_qty, status, order_item:order_items(quantity, order:orders(id, status, customer:customers(name))))",
        )
        .eq("id", productionOrderId!)
        .single();
      if (error) throw error;
      return data as ProductionTrace;
    },
  });

  const reservations = productionOrder?.reservations ?? [];
  const reservedQty = reservations.reduce((sum, reservation) => sum + reservation.quantity, 0);
  const pendingQty = reservations.reduce((sum, reservation) => sum + reservation.pending_qty, 0);
  const isStockOnly = reservations.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Ordem de produção</DialogTitle>
        </DialogHeader>

        {isLoading && <Card className="h-40 animate-pulse bg-muted" />}

        {!isLoading && productionOrder && (
          <div className="space-y-4">
            <section className="border-b pb-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-primary">
                      OP #{String(productionOrder.op_number).padStart(4, "0")}
                    </span>
                    <Badge>{PRODUCTION_STAGE_LABELS[productionOrder.stage]}</Badge>
                    <Badge variant="secondary">
                      {PRODUCTION_STATUS_LABELS[productionOrder.status]}
                    </Badge>
                    {isStockOnly && <Badge variant="outline">Somente estoque</Badge>}
                  </div>
                  <h3 className="text-xl font-semibold">
                    {productionOrder.product?.name ?? "Produto"}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Factory className="size-3.5" />
                      Criada em {formatDate(productionOrder.created_at)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="size-3.5" />
                      {productionOrder.due_date
                        ? `Previsão ${new Intl.DateTimeFormat("pt-BR", {
                            timeZone: "UTC",
                          }).format(new Date(`${productionOrder.due_date}T12:00:00Z`))}`
                        : "Prazo não definido"}
                    </span>
                  </div>
                </div>
                <Button
                  className="shrink-0"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void printProductionOrder(productionOrder).catch((error) =>
                      toast.error(error instanceof Error ? error.message : "Erro ao imprimir OP"),
                    )
                  }
                >
                  <Printer className="mr-2 size-4" />
                  Imprimir
                </Button>
              </div>
              {productionOrder.notes && (
                <div className="mt-4 flex gap-2 rounded-md bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
                  <FileText className="mt-0.5 size-4 shrink-0" />
                  <p>{productionOrder.notes}</p>
                </div>
              )}
            </section>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Card className="p-3">
                <Factory className="mb-2 size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Planejado</p>
                <p className="text-xl font-semibold tabular-nums">
                  {productionOrder.planned_qty}
                </p>
              </Card>
              <Card className="p-3">
                <PackageCheck className="mb-2 size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Produzido</p>
                <p className="text-xl font-semibold tabular-nums">
                  {productionOrder.produced_qty ?? 0}
                </p>
              </Card>
              <Card className="p-3">
                <Users className="mb-2 size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Reservado clientes</p>
                <p className="text-xl font-semibold tabular-nums">{reservedQty}</p>
              </Card>
              <Card className="p-3">
                <PackagePlus className="mb-2 size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Excedente</p>
                <p className="text-xl font-semibold tabular-nums">
                  {productionOrder.surplus_qty}
                </p>
              </Card>
            </div>

            {isStockOnly && (
              <Card className="p-4 text-sm text-muted-foreground">
                Esta ordem nao possui pedido de cliente vinculado. Ao concluir, a quantidade
                confirmada entra como estoque disponivel.
              </Card>
            )}

            {!isStockOnly && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Pedidos vinculados</h3>
                  <Badge variant={pendingQty > 0 ? "outline" : "secondary"}>
                    {pendingQty > 0 ? `${pendingQty} pendente` : "Sem pendencias"}
                  </Badge>
                </div>
                {reservations.map((reservation) => {
                  const orderId = reservation.order_item?.order?.id;
                  return (
                    <Card
                      key={reservation.id}
                      role={orderId ? "button" : undefined}
                      tabIndex={orderId ? 0 : undefined}
                      className="cursor-pointer p-3 transition hover:border-primary/50 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      onClick={() => orderId && onOrderSelect?.(orderId)}
                      onKeyDown={(event) => {
                        if (!orderId || (event.key !== "Enter" && event.key !== " ")) return;
                        event.preventDefault();
                        onOrderSelect?.(orderId);
                      }}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-medium">
                            {reservation.order_item?.order?.customer?.name ?? "Cliente"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Pedido #{orderId?.slice(0, 8)}
                          </p>
                        </div>
                        <Badge variant="secondary">{reservation.status}</Badge>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Reservado {reservation.quantity} | pronto {reservation.allocated_qty} |
                        pendente {reservation.pending_qty}
                      </p>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

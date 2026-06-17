import { useQuery } from "@tanstack/react-query";
import { Factory, PackageCheck, PackagePlus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  PRODUCTION_STAGE_LABELS,
  PRODUCTION_STATUS_LABELS,
  type ProductionStage,
  type ProductionStatus,
} from "@/lib/production-status";

type ProductionTrace = {
  id: string;
  created_at: string;
  notes: string | null;
  planned_qty: number;
  produced_qty: number | null;
  allocated_customer_qty: number;
  surplus_qty: number;
  stage: ProductionStage;
  status: ProductionStatus;
  product: { name: string } | null;
  reservations?: Array<{
    id: string;
    quantity: number;
    allocated_qty: number;
    pending_qty: number;
    status: string;
    order_item: {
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
          "id, created_at, notes, planned_qty, produced_qty, allocated_customer_qty, surplus_qty, stage, status, product:products(name), reservations:production_reservations(id, quantity, allocated_qty, pending_qty, status, order_item:order_items(order:orders(id, status, customer:customers(name))))",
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
          <DialogTitle>Rastreio da producao</DialogTitle>
        </DialogHeader>

        {isLoading && <Card className="h-40 animate-pulse bg-muted" />}

        {!isLoading && productionOrder && (
          <div className="space-y-4">
            <Card className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{PRODUCTION_STAGE_LABELS[productionOrder.stage]}</Badge>
                <Badge variant="secondary">
                  {PRODUCTION_STATUS_LABELS[productionOrder.status]}
                </Badge>
                {isStockOnly && <Badge variant="outline">Producao para estoque</Badge>}
              </div>
              <div>
                <p className="text-lg font-semibold">
                  {productionOrder.product?.name ?? "Produto"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Ordem #{productionOrder.id.slice(0, 8)} criada em{" "}
                  {formatDate(productionOrder.created_at)}
                </p>
              </div>
              {productionOrder.notes && (
                <p className="text-sm text-muted-foreground">{productionOrder.notes}</p>
              )}
            </Card>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Card className="p-3">
                <Factory className="mb-2 size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Planejado</p>
                <p className="text-xl font-semibold">{productionOrder.planned_qty}</p>
              </Card>
              <Card className="p-3">
                <PackageCheck className="mb-2 size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Produzido</p>
                <p className="text-xl font-semibold">{productionOrder.produced_qty ?? 0}</p>
              </Card>
              <Card className="p-3">
                <Users className="mb-2 size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Reservado clientes</p>
                <p className="text-xl font-semibold">{reservedQty}</p>
              </Card>
              <Card className="p-3">
                <PackagePlus className="mb-2 size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Excedente</p>
                <p className="text-xl font-semibold">{productionOrder.surplus_qty}</p>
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

import { Badge } from "@/components/ui/badge";
import { PackageCheck, Warehouse } from "lucide-react";

export function ProductionOrderDetails({
  reservations,
  onOrderSelect,
}: {
  reservations: Array<{
    id: string;
    quantity: number;
    allocated_qty: number;
    pending_qty: number;
    status: string;
    order_item?: {
      order?: {
        id: string;
        customer?: { name: string | null } | null;
      } | null;
    } | null;
  }>;
  onOrderSelect?: (orderId: string) => void;
}) {
  if (reservations.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
        <Warehouse className="size-4" />
        Produção destinada integralmente ao estoque
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {reservations.map((reservation) => (
        <button
          type="button"
          key={reservation.id}
          disabled={!reservation.order_item?.order?.id}
          className="w-full rounded-md border bg-background px-3 py-2 text-left transition hover:border-primary/40 hover:bg-muted/30 disabled:cursor-default disabled:opacity-100"
          onClick={(event) => {
            event.stopPropagation();
            const orderId = reservation.order_item?.order?.id;
            if (orderId) onOrderSelect?.(orderId);
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-xs font-medium">
              <PackageCheck className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">
                {reservation.order_item?.order?.customer?.name ?? "Cliente"} · Pedido #
                {reservation.order_item?.order?.id.slice(0, 6)}
              </span>
            </span>
            <Badge variant="secondary">{reservation.quantity} un.</Badge>
          </div>
          <p className="mt-1 pl-5.5 text-xs text-muted-foreground">
            {reservation.allocated_qty} prontas · {reservation.pending_qty} pendentes
          </p>
        </button>
      ))}
    </div>
  );
}

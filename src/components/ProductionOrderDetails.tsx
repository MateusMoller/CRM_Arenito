import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function ProductionOrderDetails({
  reservations,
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
}) {
  if (reservations.length === 0) {
    return <p className="text-xs text-muted-foreground">Ordem para reposicao de estoque.</p>;
  }

  return (
    <div className="space-y-2">
      {reservations.map((reservation) => (
        <Card key={reservation.id} className="p-2">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-xs">
              {reservation.order_item?.order?.customer?.name ?? "Cliente"} - #
              {reservation.order_item?.order?.id.slice(0, 6)}
            </span>
            <Badge variant="secondary">{reservation.status}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Reservado {reservation.quantity} | pronto {reservation.allocated_qty} | pendente{" "}
            {reservation.pending_qty}
          </p>
        </Card>
      ))}
    </div>
  );
}

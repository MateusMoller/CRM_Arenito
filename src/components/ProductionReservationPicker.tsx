import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type EligibleOrderItem = {
  id: string;
  quantity: number;
  product_id: string;
  order?: {
    id: string;
    created_at: string;
    customer?: { name: string | null } | null;
  } | null;
};

export type ReservationDraft = {
  orderItemId: string;
  quantity: number;
};

export function ProductionReservationPicker({
  items,
  value,
  onChange,
}: {
  items: EligibleOrderItem[];
  value: ReservationDraft[];
  onChange: (next: ReservationDraft[]) => void;
}) {
  function update(index: number, patch: Partial<ReservationDraft>) {
    onChange(value.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>Reservas de pedidos</Label>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange([...value, { orderItemId: "", quantity: 1 }])}
        >
          Adicionar reserva
        </Button>
      </div>
      <div className="space-y-2">
        {value.map((reservation, index) => {
          const selected = items.find((item) => item.id === reservation.orderItemId);
          return (
            <div key={index} className="grid gap-2 sm:grid-cols-[1fr_100px_auto]">
              <Select
                value={reservation.orderItemId}
                onValueChange={(orderItemId) => update(index, { orderItemId })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Item de pedido" />
                </SelectTrigger>
                <SelectContent>
                  {items.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.order?.customer?.name ?? "Cliente"} - {item.quantity} un - #
                      {item.order?.id.slice(0, 6)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                min={1}
                max={selected?.quantity}
                value={reservation.quantity}
                onChange={(event) => update(index, { quantity: Number(event.target.value) })}
              />
              <Button
                type="button"
                variant="ghost"
                onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
              >
                Remover
              </Button>
            </div>
          );
        })}
        {value.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Sem reserva vinculada. A producao entrara integralmente em estoque ao concluir.
          </p>
        )}
      </div>
    </div>
  );
}

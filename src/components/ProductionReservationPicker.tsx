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
import { Link2, Plus, Trash2 } from "lucide-react";

export type EligibleOrderItem = {
  id: string;
  quantity: number;
  production_required_qty?: number;
  available_production_qty?: number;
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
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-start gap-2">
          <Link2 className="mt-0.5 size-4 text-muted-foreground" />
          <div>
            <Label>Pedidos vinculados</Label>
            <p className="text-xs text-muted-foreground">
              Agrupe necessidades do mesmo produto nesta OP.
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange([...value, { orderItemId: "", quantity: 1 }])}
        >
          <Plus className="mr-1 size-4" />
          Adicionar
        </Button>
      </div>
      <div className="space-y-2">
        {value.map((reservation, index) => {
          const selected = items.find((item) => item.id === reservation.orderItemId);
          return (
            <div
              key={index}
              className="grid gap-2 rounded-md border p-2 sm:grid-cols-[minmax(0,1fr)_110px_40px] sm:items-center"
            >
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
                      {item.order?.customer?.name ?? "Cliente"} -{" "}
                      {item.available_production_qty ??
                        item.production_required_qty ??
                        item.quantity}{" "}
                      un - #
                      {item.order?.id.slice(0, 6)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                aria-label="Quantidade reservada"
                type="number"
                min={1}
                max={
                  selected?.available_production_qty ??
                  selected?.production_required_qty ??
                  selected?.quantity
                }
                value={reservation.quantity}
                onChange={(event) => update(index, { quantity: Number(event.target.value) })}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Remover pedido vinculado"
                className="justify-self-end text-destructive"
                onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          );
        })}
        {value.length === 0 && (
          <div className="rounded-md border border-dashed bg-muted/20 px-4 py-5 text-center">
            <p className="text-sm font-medium">Producao para estoque</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sem pedidos vinculados, toda a quantidade produzida entrara no estoque.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

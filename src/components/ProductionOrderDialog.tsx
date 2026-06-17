import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { toast } from "sonner";
import {
  ProductionReservationPicker,
  type EligibleOrderItem,
  type ReservationDraft,
} from "@/components/ProductionReservationPicker";
import { createProductionOrder } from "@/lib/production";

type ProductOption = {
  id: string;
  name: string;
  active: boolean;
};

export function ProductionOrderDialog({
  open,
  onOpenChange,
  products,
  orderItems,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: ProductOption[];
  orderItems: EligibleOrderItem[];
  onCreated: () => void;
}) {
  const [productId, setProductId] = useState("");
  const [plannedQty, setPlannedQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [reservations, setReservations] = useState<ReservationDraft[]>([]);
  const [saving, setSaving] = useState(false);

  const eligibleItems = productId
    ? orderItems.filter((item) => item.product_id === productId)
    : orderItems;
  const reservedQty = reservations.reduce((sum, item) => sum + item.quantity, 0);
  const expectedSurplus = Math.max(0, plannedQty - reservedQty);

  async function submit() {
    setSaving(true);
    try {
      await createProductionOrder({
        productId,
        plannedQty,
        notes,
        reservations,
      });
      toast.success("Ordem de producao criada");
      setProductId("");
      setPlannedQty(1);
      setNotes("");
      setReservations([]);
      onOpenChange(false);
      onCreated();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao criar ordem de producao");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova ordem de producao</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <div className="space-y-2">
              <Label>Produto</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o produto" />
                </SelectTrigger>
                <SelectContent>
                  {products
                    .filter((product) => product.active)
                    .map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantidade</Label>
              <Input
                type="number"
                min={1}
                value={plannedQty}
                onChange={(event) => setPlannedQty(Number(event.target.value))}
              />
            </div>
          </div>

          <ProductionReservationPicker
            items={eligibleItems}
            value={reservations}
            onChange={setReservations}
          />

          <div className="grid gap-2 rounded-md border p-3 text-sm sm:grid-cols-3">
            <span>Planejado: {plannedQty}</span>
            <span>Reservado: {reservedQty}</span>
            <span>Excedente previsto: {expectedSurplus}</span>
          </div>

          <div className="space-y-2">
            <Label>Observacoes</Label>
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>

          <Button className="w-full" onClick={submit} disabled={saving}>
            {saving ? "Salvando..." : "Criar ordem"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

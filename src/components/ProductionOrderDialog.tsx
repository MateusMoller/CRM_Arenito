import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ProductionReservationPicker,
  type EligibleOrderItem,
  type ReservationDraft,
} from "@/components/ProductionReservationPicker";
import { createProductionOrder, updateProductionOrder } from "@/lib/production";
import { CalendarDays, Factory, PackageCheck, Warehouse } from "lucide-react";

type ProductOption = {
  id: string;
  name: string;
  active: boolean;
};

export type EditableProductionOrder = {
  id: string;
  product_id: string;
  planned_qty: number;
  due_date: string | null;
  notes: string | null;
  reservations?: Array<{ order_item_id: string; quantity: number }>;
};

export function ProductionOrderDialog({
  open,
  onOpenChange,
  products,
  orderItems,
  editingOrder,
  initialOrderItem,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: ProductOption[];
  orderItems: EligibleOrderItem[];
  editingOrder?: EditableProductionOrder | null;
  initialOrderItem?: EligibleOrderItem | null;
  onCreated: () => void;
}) {
  const [productId, setProductId] = useState("");
  const [plannedQty, setPlannedQty] = useState(1);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [reservations, setReservations] = useState<ReservationDraft[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingOrder) {
      setProductId(editingOrder.product_id);
      setPlannedQty(editingOrder.planned_qty);
      setDueDate(editingOrder.due_date ?? "");
      setNotes(editingOrder.notes ?? "");
      setReservations(
        (editingOrder.reservations ?? []).map((reservation) => ({
          orderItemId: reservation.order_item_id,
          quantity: reservation.quantity,
        })),
      );
      return;
    }
    if (initialOrderItem) {
      const needed =
        initialOrderItem.available_production_qty ??
        initialOrderItem.production_required_qty ??
        initialOrderItem.quantity;
      setProductId(initialOrderItem.product_id);
      setPlannedQty(Math.max(1, needed));
      setReservations([{ orderItemId: initialOrderItem.id, quantity: needed }]);
      setDueDate("");
      setNotes("");
      return;
    }
    setProductId("");
    setPlannedQty(1);
    setDueDate("");
    setNotes("");
    setReservations([]);
  }, [editingOrder, initialOrderItem, open]);

  const eligibleItems = (productId
    ? orderItems.filter((item) => item.product_id === productId)
    : orderItems
  )
    .map((item) => {
      const currentQty =
        editingOrder?.reservations?.find((reservation) => reservation.order_item_id === item.id)
          ?.quantity ?? 0;
      return {
        ...item,
        available_production_qty: (item.available_production_qty ?? 0) + currentQty,
      };
    })
    .filter((item) => item.available_production_qty > 0);
  const reservedQty = reservations.reduce((sum, item) => sum + item.quantity, 0);
  const expectedSurplus = Math.max(0, plannedQty - reservedQty);

  async function submit() {
    setSaving(true);
    try {
      const input = {
        productId,
        plannedQty,
        dueDate,
        notes,
        reservations,
      };
      if (editingOrder) {
        await updateProductionOrder(editingOrder.id, input);
      } else {
        await createProductionOrder(input);
      }
      toast.success(editingOrder ? "Planejamento atualizado" : "Ordem de producao criada");
      setProductId("");
      setPlannedQty(1);
      setDueDate("");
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
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-md bg-primary/10 text-primary">
              <Factory className="size-4" />
            </span>
            <span>
              {editingOrder ? "Editar planejamento da OP" : "Planejar ordem de producao"}
            </span>
          </DialogTitle>
          <DialogDescription>
            Defina o volume, o prazo e os pedidos que serão atendidos por esta ordem.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <section className="grid gap-4 border-b pb-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Produto</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger disabled={Boolean(editingOrder || initialOrderItem)}>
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
              <Label htmlFor="production-due-date">
                Data prevista <span className="text-destructive">*</span>
              </Label>
              <Input
                id="production-due-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="production-planned-qty">Quantidade a produzir</Label>
              <Input
                id="production-planned-qty"
                type="number"
                min={1}
                value={plannedQty}
                onChange={(event) => setPlannedQty(Number(event.target.value))}
              />
            </div>
          </section>

          <ProductionReservationPicker
            items={eligibleItems}
            value={reservations}
            onChange={setReservations}
          />

          <div className="grid grid-cols-3 divide-x overflow-hidden rounded-md border bg-muted/20 text-center">
            <div className="px-2 py-3">
              <Factory className="mx-auto mb-1 size-4 text-muted-foreground" />
              <p className="text-xl font-semibold tabular-nums">{plannedQty}</p>
              <p className="text-xs text-muted-foreground">Produção total</p>
            </div>
            <div className="px-2 py-3">
              <PackageCheck className="mx-auto mb-1 size-4 text-muted-foreground" />
              <p className="text-xl font-semibold tabular-nums">{reservedQty}</p>
              <p className="text-xs text-muted-foreground">Para pedidos</p>
            </div>
            <div className="px-2 py-3">
              <Warehouse className="mx-auto mb-1 size-4 text-muted-foreground" />
              <p className="text-xl font-semibold tabular-nums">{expectedSurplus}</p>
              <p className="text-xs text-muted-foreground">Para estoque</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="production-notes">Observacoes</Label>
            <Textarea
              id="production-notes"
              className="min-h-20 resize-y"
              placeholder="Instrucoes, acabamento ou observacoes para a producao"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" />
              {dueDate ? "Prazo de produção definido" : "Informe a data prevista"}
            </p>
            <Button
              className="w-full sm:w-auto"
              onClick={submit}
              disabled={saving || !productId || !dueDate || plannedQty < 1}
            >
              {saving ? "Salvando..." : editingOrder ? "Salvar planejamento" : "Criar ordem"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

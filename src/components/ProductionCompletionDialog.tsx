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
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { completeProductionOrder } from "@/lib/production";
import { CheckCircle2, Factory, PackageCheck } from "lucide-react";

export function ProductionCompletionDialog({
  open,
  onOpenChange,
  productionOrder,
  onCompleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productionOrder: { id: string; planned_qty: number; reserved_qty: number } | null;
  onCompleted: () => void;
}) {
  const [producedQty, setProducedQty] = useState(productionOrder?.planned_qty ?? 0);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const shortage = Math.max(0, (productionOrder?.reserved_qty ?? 0) - producedQty);

  useEffect(() => {
    if (!open || !productionOrder) return;
    setProducedQty(productionOrder.planned_qty);
    setNotes("");
  }, [open, productionOrder]);

  async function submit() {
    if (!productionOrder) return;
    setSaving(true);
    try {
      await completeProductionOrder({
        productionOrderId: productionOrder.id,
        producedQty,
        notes,
      });
      toast.success("Producao concluida");
      onOpenChange(false);
      onCompleted();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao concluir producao");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-md bg-primary/10 text-primary">
              <CheckCircle2 className="size-4" />
            </span>
            Concluir produção
          </DialogTitle>
          <DialogDescription>
            Confirme o resultado final para distribuir as reservas e registrar o excedente.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 divide-x rounded-md border bg-muted/20 text-center">
            <div className="px-3 py-3">
              <Factory className="mx-auto mb-1 size-4 text-muted-foreground" />
              <p className="text-xl font-semibold tabular-nums">
                {productionOrder?.planned_qty ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">Planejado</p>
            </div>
            <div className="px-3 py-3">
              <PackageCheck className="mx-auto mb-1 size-4 text-muted-foreground" />
              <p className="text-xl font-semibold tabular-nums">
                {productionOrder?.reserved_qty ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">Reservado</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="completed-production-qty">Quantidade produzida</Label>
            <Input
              id="completed-production-qty"
              type="number"
              min={0}
              value={producedQty}
              onChange={(event) => setProducedQty(Number(event.target.value))}
            />
          </div>
          {shortage > 0 && (
            <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
              Faltam {shortage} unidades para atender todas as reservas. O sistema atendera os
              pedidos parcialmente pela ordem de criacao e deixara o restante pendente.
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="completed-production-notes">Observações finais</Label>
            <Textarea
              id="completed-production-notes"
              placeholder="Registre perdas, ajustes ou observações do lote"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>
          <Button className="w-full" onClick={submit} disabled={saving}>
            {saving ? "Concluindo..." : "Confirmar conclusao"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

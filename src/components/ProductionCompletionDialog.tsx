import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import { completeProductionOrder } from "@/lib/production";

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
          <DialogTitle>Concluir producao</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Quantidade produzida</Label>
            <Input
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
            <Label>Observacoes</Label>
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
          <Button className="w-full" onClick={submit} disabled={saving}>
            {saving ? "Concluindo..." : "Confirmar conclusao"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

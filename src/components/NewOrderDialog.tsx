import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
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
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

interface Line {
  product_id: string;
  quantity: number;
  unit_price: number;
}

export function NewOrderDialog({
  open,
  onOpenChange,
  customerId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  customerId?: string | null;
  onCreated?: () => void;
}) {
  const [selectedCustomer, setSelectedCustomer] = useState<string>(customerId ?? "");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [saving, setSaving] = useState(false);

  const { data: products } = useQuery({
    queryKey: ["products-available"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: customers } = useQuery({
    queryKey: ["customers-mini"],
    queryFn: async () => {
      const { data } = await supabase.from("customers").select("id,name").order("name");
      return data ?? [];
    },
    enabled: !customerId,
  });

  function addLine() {
    setLines([...lines, { product_id: "", quantity: 1, unit_price: 0 }]);
  }
  function updateLine(i: number, patch: Partial<Line>) {
    setLines(lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function removeLine(i: number) {
    setLines(lines.filter((_, idx) => idx !== i));
  }

  function onProductChange(i: number, productId: string) {
    const p = products?.find((x) => x.id === productId);
    updateLine(i, { product_id: productId, unit_price: p ? Number(p.price) : 0 });
  }

  async function submit() {
    const cust = customerId ?? selectedCustomer;
    if (!cust) return toast.error("Selecione um cliente");
    if (lines.length === 0) return toast.error("Adicione ao menos um item");
    if (lines.some((l) => !l.product_id || l.quantity <= 0)) return toast.error("Itens inválidos");

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data: order, error } = await supabase
        .from("orders")
        .insert({ customer_id: cust, notes: notes || null, created_by: user?.id ?? null })
        .select()
        .single();
      if (error) throw error;

      const items = lines.map((l) => ({ ...l, order_id: order.id }));
      const { error: e2 } = await supabase.from("order_items").insert(items);
      if (e2) {
        // rollback order
        await supabase.from("orders").delete().eq("id", order.id);
        throw e2;
      }
      toast.success("Pedido criado!");
      setLines([]);
      setNotes("");
      onOpenChange(false);
      onCreated?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao criar pedido");
    } finally {
      setSaving(false);
    }
  }

  const total = lines.reduce((s, l) => s + l.quantity * l.unit_price, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Novo pedido</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {!customerId && (
            <div className="space-y-2">
              <Label>Cliente</Label>
              <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar cliente" />
                </SelectTrigger>
                <SelectContent>
                  {customers?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Itens</Label>
              <Button type="button" size="sm" variant="outline" onClick={addLine}>
                <Plus className="size-3 mr-1" /> Adicionar
              </Button>
            </div>
            <div className="space-y-2">
              {lines.map((l, i) => {
                const p = products?.find((x) => x.id === l.product_id);
                const avail = p ? p.stock_qty - p.reserved_qty : 0;
                return (
                  <div key={i} className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Select value={l.product_id} onValueChange={(v) => onProductChange(i, v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Produto" />
                        </SelectTrigger>
                        <SelectContent>
                          {products?.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name} (disp: {p.stock_qty - p.reserved_qty})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-24">
                      <Input
                        type="number"
                        min={1}
                        value={l.quantity}
                        onChange={(e) => updateLine(i, { quantity: Number(e.target.value) })}
                      />
                      {l.product_id && l.quantity > avail && (
                        <p className="mt-1 text-[11px] leading-tight text-warning">
                          Reserva {Math.max(0, avail)} e produz {l.quantity - Math.max(0, avail)}
                        </p>
                      )}
                    </div>
                    <div className="w-28">
                      <Input
                        type="number"
                        step="0.01"
                        value={l.unit_price}
                        onChange={(e) => updateLine(i, { unit_price: Number(e.target.value) })}
                      />
                    </div>
                    <Button type="button" size="icon" variant="ghost" onClick={() => removeLine(i)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
              {lines.length === 0 && <p className="text-sm text-muted-foreground">Nenhum item.</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Observações</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-lg font-semibold">Total: R$ {total.toFixed(2)}</span>
            <Button onClick={submit} disabled={saving}>
              {saving ? "Salvando..." : "Criar pedido"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

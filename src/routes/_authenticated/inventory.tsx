import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Package } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/inventory")({
  head: () => ({ meta: [{ title: "Estoque - GestãoPro" }] }),
  component: Inventory,
});

function Inventory() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", sku: "", price: 0, stock_qty: 0 });

  const { data: products } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: stockMovements } = useQuery({
    queryKey: ["stock-movements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stock_movements")
        .select(
          "id, movement_type, quantity, stock_delta, reserved_delta, created_at, product:products(name)",
        )
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("products").insert(form);
    if (error) return toast.error(error.message);
    toast.success("Produto criado");
    setForm({ name: "", sku: "", price: 0, stock_qty: 0 });
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["products"] });
  }

  async function adjustStock(id: string, delta: number) {
    const p = products?.find((x) => x.id === id);
    if (!p) return;
    const next = p.stock_qty + delta;
    if (next < p.reserved_qty) return toast.error("Estoque ficaria abaixo do reservado");
    const { error } = await supabase.from("products").update({ stock_qty: next }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["products"] });
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Estoque</h1>
          <p className="text-muted-foreground">Produtos e disponibilidade</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4 mr-1" /> Novo produto
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo produto</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>Nome *</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>SKU</Label>
                <Input
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Preço (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Estoque inicial</Label>
                  <Input
                    type="number"
                    value={form.stock_qty}
                    onChange={(e) => setForm({ ...form, stock_qty: Number(e.target.value) })}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full">
                Salvar
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {products?.map((p) => {
          const avail = p.stock_qty - p.reserved_qty;
          return (
            <Card key={p.id} className="p-4 flex items-center gap-4">
              <div className="rounded-md bg-primary/10 text-primary p-3">
                <Package className="size-5" />
              </div>
              <div className="flex-1">
                <p className="font-medium">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {p.sku || "—"} • R$ {Number(p.price).toFixed(2)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">
                  Total: {p.stock_qty} • Reservado: {p.reserved_qty}
                </p>
                <p className={`font-semibold ${avail <= 0 ? "text-destructive" : "text-success"}`}>
                  Disponível: {avail}
                </p>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => adjustStock(p.id, -1)}>
                  -
                </Button>
                <Button size="sm" variant="outline" onClick={() => adjustStock(p.id, +1)}>
                  +
                </Button>
                <Button size="sm" variant="outline" onClick={() => adjustStock(p.id, +10)}>
                  +10
                </Button>
              </div>
            </Card>
          );
        })}
        {products?.length === 0 && (
          <p className="text-muted-foreground">Nenhum produto cadastrado.</p>
        )}
      </div>

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Movimentos de estoque</h2>
        <div className="space-y-2">
          {(stockMovements ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum movimento registrado.</p>
          )}
          {stockMovements?.map((movement) => (
            <div
              key={movement.id}
              className="flex flex-col gap-1 border-b py-2 text-sm last:border-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <span>
                {movement.product?.name ?? "Produto"} - {movement.movement_type}
              </span>
              <span className="text-muted-foreground">
                Qtd: {movement.quantity} | Estoque {movement.stock_delta >= 0 ? "+" : ""}
                {movement.stock_delta} | Reservado {movement.reserved_delta >= 0 ? "+" : ""}
                {movement.reserved_delta}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

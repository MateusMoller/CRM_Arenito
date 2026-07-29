import { useEffect, useState } from "react";
import { Boxes, History, LockKeyhole, Package, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { getProductImageUrl } from "@/lib/product-catalog";

type InventoryProduct = {
  id: string;
  name: string;
  sku: string | null;
  image_path: string | null;
  price_pf: number;
  price_pj: number;
  stock_qty: number;
  reserved_qty: number;
  active: boolean;
  unit_measure?: { name: string; code: string } | null;
};

type InventoryMovement = {
  id: string;
  movement_type: string;
  quantity: number;
  stock_delta: number;
  created_at: string;
  notes: string | null;
  product?: { id: string; name: string } | null;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function InventoryProductDialog({
  product,
  movements,
  open,
  canEdit,
  onOpenChange,
  onSaved,
}: {
  product: InventoryProduct | null;
  movements: InventoryMovement[];
  open: boolean;
  canEdit: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !product) return;
    setQuantity(String(product.stock_qty));
    setReason("");
    setEmail("");
    setPassword("");
    void getProductImageUrl(product.image_path).then(setImageUrl);
  }, [open, product]);

  if (!product) return null;

  const available = product.stock_qty - product.reserved_qty;
  const productMovements = movements
    .filter((movement) => movement.product?.id === product.id)
    .slice(0, 8);

  async function saveAdjustment() {
    if (!product) return;
    const nextQuantity = Number(quantity);
    if (!Number.isInteger(nextQuantity) || nextQuantity < 0) {
      toast.error("Informe uma quantidade inteira e nao negativa");
      return;
    }
    if (nextQuantity < product.reserved_qty) {
      toast.error(`O estoque nao pode ficar abaixo do reservado (${product.reserved_qty})`);
      return;
    }
    if (!reason.trim()) {
      toast.error("Informe o motivo do ajuste");
      return;
    }
    if (!email.trim() || !password) {
      toast.error("Informe usuario e senha");
      return;
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.email || user.email.toLowerCase() !== email.trim().toLowerCase()) {
        throw new Error("Use o e-mail do usuario atualmente conectado");
      }

      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) throw new Error("Usuario ou senha invalidos");

      const { error } = await supabase.rpc("adjust_inventory_stock", {
        p_product_id: product.id,
        p_new_quantity: nextQuantity,
        p_notes: reason.trim(),
      });
      if (error) throw error;

      toast.success("Estoque ajustado e movimento registrado");
      setPassword("");
      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao ajustar estoque");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Estoque do produto</DialogTitle>
          <DialogDescription>
            Consulte a disponibilidade e o historico antes de realizar ajustes manuais.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <section className="flex gap-4 border-b pb-5">
            <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted/30">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={product.name}
                  className="size-full object-contain p-1"
                />
              ) : (
                <Package className="size-8 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold">{product.name}</h3>
                <span className="text-xs text-muted-foreground">
                  {product.active ? "Ativo" : "Inativo"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                SKU: {product.sku || "Nao informado"} | Unidade:{" "}
                {product.unit_measure?.code || product.unit_measure?.name || "Nao informada"}
              </p>
              <p className="mt-2 text-sm">
                PF {formatCurrency(Number(product.price_pf))} | PJ{" "}
                {formatCurrency(Number(product.price_pj))}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-3 overflow-hidden rounded-md border text-center">
            <div className="px-2 py-3">
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="text-xl font-semibold">{product.stock_qty}</p>
            </div>
            <div className="border-x px-2 py-3">
              <p className="text-xs text-muted-foreground">Reservado</p>
              <p className="text-xl font-semibold">{product.reserved_qty}</p>
            </div>
            <div className="bg-primary/5 px-2 py-3">
              <p className="text-xs text-muted-foreground">Disponivel</p>
              <p className="text-xl font-semibold text-primary">{available}</p>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <History className="size-4 text-muted-foreground" />
              <h3 className="font-medium">Movimentos recentes</h3>
            </div>
            {productMovements.length === 0 ? (
              <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                Nenhum movimento registrado para este produto.
              </p>
            ) : (
              <div className="divide-y rounded-md border">
                {productMovements.map((movement) => (
                  <div
                    key={movement.id}
                    className="flex flex-col gap-1 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p>{movement.movement_type}</p>
                      {movement.notes && (
                        <p className="text-xs text-muted-foreground">{movement.notes}</p>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {movement.stock_delta >= 0 ? "+" : ""}
                      {movement.stock_delta} | {formatDate(movement.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {canEdit ? (
            <section className="space-y-4 border-t pt-5">
              <div className="flex items-start gap-2">
                <LockKeyhole className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Ajuste manual autenticado</h3>
                  <p className="text-xs text-muted-foreground">
                    Confirme as credenciais do ADMIN atual. O ajuste ficara registrado.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="inventory-quantity">Nova quantidade total</Label>
                  <Input
                    id="inventory-quantity"
                    type="number"
                    min={product.reserved_qty}
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="inventory-reason">Motivo do ajuste</Label>
                  <Input
                    id="inventory-reason"
                    placeholder="Ex.: contagem fisica"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="inventory-user">Usuario (e-mail)</Label>
                  <Input
                    id="inventory-user"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="inventory-password">Senha</Label>
                  <Input
                    id="inventory-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={saveAdjustment} disabled={saving}>
                  <Save className="mr-2 size-4" />
                  {saving ? "Validando..." : "Confirmar ajuste"}
                </Button>
              </div>
            </section>
          ) : (
            <div className="flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground">
              <Boxes className="size-4" />
              Somente usuários ADMIN podem realizar ajustes manuais.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

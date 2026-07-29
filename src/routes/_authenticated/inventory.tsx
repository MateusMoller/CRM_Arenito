import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronRight, Package } from "lucide-react";
import { Card } from "@/components/ui/card";
import { InventoryProductDialog } from "@/components/InventoryProductDialog";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserRole, isAdminRole } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated/inventory")({
  head: () => ({ meta: [{ title: "Estoque - GestaoPro" }] }),
  component: Inventory,
});

function Inventory() {
  const qc = useQueryClient();
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const { data: products } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, unit_measure:unit_measures(name, code)")
        .order("name");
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
          "id, movement_type, quantity, stock_delta, reserved_delta, notes, created_at, product:products(id, name)",
        )
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const { data: role = "Colaborador" } = useQuery({
    queryKey: ["current-user-role"],
    queryFn: getCurrentUserRole,
  });

  const selectedProduct =
    products?.find((product) => product.id === selectedProductId) ?? null;

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Estoque</h1>
        <p className="text-sm text-muted-foreground">
          Consulte produtos, disponibilidade e movimentacoes
        </p>
      </div>

      <div className="grid gap-3">
        {products?.map((product) => {
          const available = product.stock_qty - product.reserved_qty;
          return (
            <Card
              key={product.id}
              role="button"
              tabIndex={0}
              className="flex cursor-pointer items-center gap-4 p-4 transition hover:border-primary/40 hover:bg-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => setSelectedProductId(product.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedProductId(product.id);
                }
              }}
            >
              <div className="rounded-md bg-primary/10 p-3 text-primary">
                <Package className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{product.name}</p>
                <p className="text-sm text-muted-foreground">
                  {product.sku || "Sem SKU"} |{" "}
                  {product.unit_measure?.code || product.unit_measure?.name || "un"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">
                  Total: {product.stock_qty} | Reservado: {product.reserved_qty}
                </p>
                <p
                  className={`font-semibold ${
                    available <= 0 ? "text-destructive" : "text-success"
                  }`}
                >
                  Disponivel: {available}
                </p>
              </div>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </Card>
          );
        })}
        {products?.length === 0 && (
          <p className="text-muted-foreground">Nenhum produto cadastrado.</p>
        )}
      </div>

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Movimentos recentes</h2>
        <div className="space-y-2">
          {(stockMovements ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum movimento registrado.</p>
          )}
          {stockMovements?.slice(0, 10).map((movement) => (
            <div
              key={movement.id}
              className="flex flex-col gap-1 border-b py-2 text-sm last:border-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <span>
                {movement.product?.name ?? "Produto"} - {movement.movement_type}
              </span>
              <span className="text-muted-foreground">
                Qtd: {movement.quantity} | Estoque {movement.stock_delta >= 0 ? "+" : ""}
                {movement.stock_delta}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <InventoryProductDialog
        product={selectedProduct}
        movements={stockMovements ?? []}
        open={Boolean(selectedProduct)}
        canEdit={isAdminRole(role)}
        onOpenChange={(nextOpen) => !nextOpen && setSelectedProductId(null)}
        onSaved={() => {
          void Promise.all([
            qc.invalidateQueries({ queryKey: ["products"] }),
            qc.invalidateQueries({ queryKey: ["stock-movements"] }),
            qc.invalidateQueries({ queryKey: ["dashboard"] }),
          ]);
        }}
      />
    </div>
  );
}

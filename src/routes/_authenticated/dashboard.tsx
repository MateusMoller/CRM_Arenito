import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Users, Package, ShoppingCart, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Painel - GestãoPro" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [c, p, o, oa] = await Promise.all([
        supabase.from("customers").select("id", { count: "exact", head: true }),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id", { count: "exact", head: true }),
        supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .not("status", "in", "(entregue,cancelado)"),
      ]);
      const lowStock = await supabase
        .from("products")
        .select("id,name,stock_qty,reserved_qty")
        .order("stock_qty", { ascending: true })
        .limit(5);
      return {
        customers: c.count ?? 0,
        products: p.count ?? 0,
        orders: o.count ?? 0,
        active: oa.count ?? 0,
        lowStock: lowStock.data ?? [],
      };
    },
  });

  const cards = [
    { label: "Clientes", value: stats?.customers ?? 0, icon: Users, color: "text-primary" },
    { label: "Produtos", value: stats?.products ?? 0, icon: Package, color: "text-warning" },
    {
      label: "Pedidos ativos",
      value: stats?.active ?? 0,
      icon: ShoppingCart,
      color: "text-success",
    },
    {
      label: "Pedidos totais",
      value: stats?.orders ?? 0,
      icon: ShoppingCart,
      color: "text-muted-foreground",
    },
  ];

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Painel</h1>
        <p className="text-muted-foreground">Visão geral do seu negócio</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Card key={c.label} className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{c.label}</p>
                <p className="text-3xl font-semibold mt-1">{c.value}</p>
              </div>
              <c.icon className={`size-8 ${c.color}`} />
            </div>
          </Card>
        ))}
      </div>
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="size-4 text-warning" />
          <h2 className="font-semibold">Estoque mais baixo</h2>
        </div>
        <div className="space-y-2">
          {(stats?.lowStock ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum produto cadastrado ainda.</p>
          )}
          {stats?.lowStock?.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between py-2 border-b last:border-0"
            >
              <span>{p.name}</span>
              <span className="text-sm text-muted-foreground">
                Disponível:{" "}
                <strong className="text-foreground">{p.stock_qty - p.reserved_qty}</strong> (
                {p.reserved_qty} reservado)
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

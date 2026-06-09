import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MessageSquare, Plus } from "lucide-react";
import { STATUS_LABELS } from "@/lib/order-status";
import { NewOrderDialog } from "@/components/NewOrderDialog";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/customers/$id")({
  head: () => ({ meta: [{ title: "Cliente - GestãoPro" }] }),
  component: CustomerDetail,
});

function CustomerDetail() {
  const { id } = Route.useParams();
  const [orderOpen, setOrderOpen] = useState(false);

  const { data: customer } = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: orders, refetch } = useQuery({
    queryKey: ["customer-orders", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(quantity, unit_price, product:products(name))")
        .eq("customer_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (!customer) return <div className="p-8">Carregando...</div>;

  return (
    <div className="p-8 space-y-6 max-w-4xl">
      <Link to="/customers" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 mr-1" /> Voltar
      </Link>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-semibold">{customer.name}</h1>
          <p className="text-muted-foreground">{customer.phone || "Sem telefone"} {customer.email && `• ${customer.email}`}</p>
          {customer.notes && <p className="mt-2 text-sm">{customer.notes}</p>}
        </div>
        <div className="flex gap-2">
          {customer.phone && (
            <Button variant="outline" asChild>
              <Link to="/chat" search={{ phone: customer.phone }}><MessageSquare className="size-4 mr-1" /> Abrir chat</Link>
            </Button>
          )}
          <Button onClick={() => setOrderOpen(true)}><Plus className="size-4 mr-1" /> Novo pedido</Button>
        </div>
      </div>

      <Card className="p-5">
        <h2 className="font-semibold mb-4">Histórico de pedidos</h2>
        <div className="space-y-2">
          {(orders ?? []).length === 0 && <p className="text-sm text-muted-foreground">Nenhum pedido ainda.</p>}
          {orders?.map((o) => (
            <div key={o.id} className="border rounded-md p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-muted-foreground">#{o.id.slice(0, 8)} • {new Date(o.created_at).toLocaleString("pt-BR")}</div>
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{STATUS_LABELS[o.status]}</Badge>
                  <span className="font-semibold">R$ {Number(o.total).toFixed(2)}</span>
                </div>
              </div>
              <ul className="text-sm text-muted-foreground space-y-0.5">
                {o.order_items?.map((it: { quantity: number; unit_price: number; product: { name: string } | null }, i: number) => (
                  <li key={i}>{it.quantity}× {it.product?.name ?? "?"} — R$ {Number(it.unit_price).toFixed(2)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <NewOrderDialog open={orderOpen} onOpenChange={setOrderOpen} customerId={customer.id} onCreated={() => refetch()} />
    </div>
  );
}

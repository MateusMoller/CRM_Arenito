import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import {
  ArrowLeft,
  Edit,
  IdCard,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { CustomerDialog } from "@/components/CustomerDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { NewOrderDialog } from "@/components/NewOrderDialog";
import {
  formatCurrency,
  formatCustomerDocument,
  formatCustomerAddress,
  getCustomerSaveErrorMessage,
  type CustomerFormValues,
} from "@/lib/customer";
import { STATUS_LABELS } from "@/lib/order-status";
import { formatPaymentMethod, formatPaymentStatus } from "@/lib/payment";

const searchSchema = z.object({
  fromChat: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/customers_/$id")({
  head: () => ({ meta: [{ title: "Cliente - GestaoPro" }] }),
  validateSearch: searchSchema,
  component: CustomerDetail,
});

function CustomerDetail() {
  const { id } = Route.useParams();
  const { fromChat } = Route.useSearch();
  const qc = useQueryClient();
  const [orderOpen, setOrderOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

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
        .select(
          "*, order_items(quantity, unit_price, product:products(name), production_reservations(quantity, allocated_qty, pending_qty, status, production_order:production_orders(id, stage, status)))",
        )
        .eq("customer_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function handleUpdate(values: CustomerFormValues) {
    const { error } = await supabase.from("customers").update(values).eq("id", id);
    if (error) {
      toast.error(getCustomerSaveErrorMessage(error.message));
      return false;
    }

    toast.success("Cliente atualizado");
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["customer", id] }),
      qc.invalidateQueries({ queryKey: ["customers"] }),
    ]);
    return true;
  }

  if (!customer) return <div className="p-8">Carregando...</div>;

  const address = formatCustomerAddress(customer);
  const totalPurchased = (orders ?? []).reduce((sum, order) => sum + Number(order.total), 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        to={fromChat ? "/chat" : "/customers"}
        search={fromChat ? ({ conversationId: fromChat } as never) : undefined}
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-1 size-4" />
        {fromChat ? "Voltar ao chat" : "Voltar"}
      </Link>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold sm:text-3xl">{customer.name}</h1>
          <div className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-4">
            <span className="inline-flex items-center gap-1">
              <IdCard className="size-4" />
              {formatCustomerDocument(customer.cpf)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone className="size-4" />
              {customer.phone || "Sem telefone"}
            </span>
            {customer.email && (
              <span className="inline-flex items-center gap-1">
                <Mail className="size-4" />
                {customer.email}
              </span>
            )}
          </div>
          {customer.notes && <p className="mt-3 max-w-3xl text-sm">{customer.notes}</p>}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Edit className="mr-1 size-4" />
            Editar cliente
          </Button>
          {customer.phone && (
            <Button variant="outline" asChild>
              <Link to="/chat" search={{ phone: customer.phone }}>
                <MessageSquare className="mr-1 size-4" />
                Abrir chat
              </Link>
            </Button>
          )}
          <Button onClick={() => setOrderOpen(true)}>
            <Plus className="mr-1 size-4" />
            Novo pedido
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Target className="size-4 text-muted-foreground" />
            <h2 className="font-semibold">Captacao</h2>
          </div>
          <p className="break-words text-sm text-muted-foreground">
            {customer.acquisition_source || "Origem nao informada."}
          </p>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <MapPin className="size-4 text-muted-foreground" />
            <h2 className="font-semibold">Endereco</h2>
          </div>
          {address ? (
            <p className="break-words text-sm text-muted-foreground">{address}</p>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum endereco cadastrado.</p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold">Resumo de compras</h2>
          <p className="mt-3 text-2xl font-semibold">{formatCurrency(totalPurchased)}</p>
          <p className="text-sm text-muted-foreground">
            {(orders ?? []).length} pedido{(orders ?? []).length === 1 ? "" : "s"} registrado
            {(orders ?? []).length === 1 ? "" : "s"}
          </p>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-4 font-semibold">Historico de compras</h2>
        <div className="space-y-2">
          {(orders ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum pedido ainda.</p>
          )}
          {orders?.map((order) => (
            <div key={order.id} className="rounded-md border p-3">
              <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-muted-foreground">
                  #{order.id.slice(0, 8)} | {new Date(order.created_at).toLocaleString("pt-BR")}
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={order.payment_paid ? "default" : "outline"}>
                    {formatPaymentStatus(order.payment_paid)}
                  </Badge>
                  <Badge variant="secondary">{STATUS_LABELS[order.status]}</Badge>
                  <span className="font-semibold">{formatCurrency(order.total)}</span>
                </div>
              </div>
              <p className="mb-2 text-xs text-muted-foreground">
                Pagamento: {formatPaymentMethod(order.payment_method)}
              </p>
              {order.freight_amount !== null && (
                <p className="mb-2 text-xs text-muted-foreground">
                  Frete: {formatCurrency(order.freight_amount)}
                  {order.freight_notes ? ` | ${order.freight_notes}` : ""}
                  {order.freight_location ? ` | Entrega: ${order.freight_location}` : ""}
                </p>
              )}
              <ul className="space-y-0.5 text-sm text-muted-foreground">
                {order.order_items?.map(
                  (
                    item: {
                      quantity: number;
                      unit_price: number;
                      product: { name: string } | null;
                      production_reservations?: Array<{
                        quantity: number;
                        allocated_qty: number;
                        pending_qty: number;
                        status: string;
                        production_order?: { id: string; stage: string; status: string } | null;
                      }>;
                    },
                    index: number,
                  ) => {
                    const reservation = item.production_reservations?.[0];
                    return (
                      <li key={index}>
                        {item.quantity}x {item.product?.name ?? "Produto"} -{" "}
                        {formatCurrency(item.unit_price)}
                        {reservation ? (
                          <span className="block text-xs text-primary">
                            Producao #{reservation.production_order?.id.slice(0, 6)} | etapa{" "}
                            {reservation.production_order?.stage} | pronto{" "}
                            {reservation.allocated_qty} | pendente {reservation.pending_qty}
                          </span>
                        ) : (
                          <span className="block text-xs text-warning">
                            Pendente de producao/reserva
                          </span>
                        )}
                      </li>
                    );
                  },
                )}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <CustomerDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        customer={customer}
        onSubmit={handleUpdate}
      />
      <NewOrderDialog
        open={orderOpen}
        onOpenChange={setOrderOpen}
        customerId={customer.id}
        onCreated={() => refetch()}
      />
    </div>
  );
}

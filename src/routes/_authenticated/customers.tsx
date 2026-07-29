import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { MapPin, Plus, Search, User } from "lucide-react";
import { toast } from "sonner";
import { CustomerDialog } from "@/components/CustomerDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import {
  formatCustomerDocument,
  getCustomerDocumentType,
  formatCustomerAddress,
  getCustomerSaveErrorMessage,
  type CustomerFormValues,
} from "@/lib/customer";

export const Route = createFileRoute("/_authenticated/customers")({
  head: () => ({ meta: [{ title: "Clientes - GestaoPro" }] }),
  component: Customers,
});

function Customers() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const { data: customers } = useQuery({
    queryKey: ["customers", q],
    queryFn: async () => {
      let query = supabase.from("customers").select("*").order("created_at", { ascending: false });
      if (q) {
        query = query.or(
          [
            `name.ilike.%${q}%`,
            `phone.ilike.%${q}%`,
            `cpf.ilike.%${q}%`,
            `email.ilike.%${q}%`,
            `acquisition_source.ilike.%${q}%`,
            `address_street.ilike.%${q}%`,
            `address_neighborhood.ilike.%${q}%`,
            `address_city.ilike.%${q}%`,
          ].join(","),
        );
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  async function handleCreate(values: CustomerFormValues) {
    const { error } = await supabase.from("customers").insert(values);
    if (error) {
      toast.error(getCustomerSaveErrorMessage(error.message));
      return false;
    }

    toast.success("Cliente cadastrado");
    await qc.invalidateQueries({ queryKey: ["customers"] });
    return true;
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Clientes</h1>
          <p className="text-muted-foreground">Cadastro, endereco e historico de compras</p>
        </div>
        <Button className="h-11 w-full sm:w-auto" onClick={() => setOpen(true)}>
          <Plus className="mr-1 size-4" />
          Novo cliente
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, CPF/CNPJ, telefone, origem ou endereco..."
            className="pl-9"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
        <div className="divide-y">
          {(customers ?? []).map((customer) => {
            const address = formatCustomerAddress(customer);
            return (
              <Link
                key={customer.id}
                to="/customers/$id"
                params={{ id: customer.id }}
                className="flex items-start gap-4 rounded-md px-2 py-3 transition hover:bg-muted/50"
              >
                <div className="rounded-full bg-primary/10 p-2 text-primary">
                  <User className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium">{customer.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {customer.phone || customer.email || "Sem contato"}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {customer.cpf && (
                      <span>
                        {getCustomerDocumentType(customer.cpf)}:{" "}
                        {formatCustomerDocument(customer.cpf)}
                      </span>
                    )}
                    {customer.acquisition_source && (
                      <span>Origem: {customer.acquisition_source}</span>
                    )}
                  </div>
                  {address && (
                    <p className="mt-1 flex items-start gap-1 text-sm text-muted-foreground">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" />
                      <span className="break-words">{address}</span>
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
          {customers?.length === 0 && (
            <p className="py-8 text-center text-muted-foreground">Nenhum cliente cadastrado</p>
          )}
        </div>
      </Card>

      <CustomerDialog open={open} onOpenChange={setOpen} onSubmit={handleCreate} />
    </div>
  );
}

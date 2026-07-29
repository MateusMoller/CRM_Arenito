import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatCustomerAddress } from "@/lib/customer";
import { getProductPriceForDocument } from "@/lib/product-catalog";
import { PAYMENT_METHODS } from "@/lib/payment";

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
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentPaid, setPaymentPaid] = useState(false);
  const [freightAmount, setFreightAmount] = useState("");
  const [freightLocation, setFreightLocation] = useState("");
  const [freightNotes, setFreightNotes] = useState("");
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

  const { data: customers, isLoading: customersLoading } = useQuery({
    queryKey: ["customers-mini"],
    queryFn: async () => {
      const { data } = await supabase
        .from("customers")
        .select(
          "id,name,cpf,address_street,address_number,address_complement,address_neighborhood,address_city,address_state,address_postal_code",
        )
        .order("name");
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!open || !customerId || freightLocation) return;
    const customer = customers?.find((item) => item.id === customerId);
    if (customer) setFreightLocation(formatCustomerAddress(customer));
  }, [customerId, customers, freightLocation, open]);

  function addLine() {
    setLines((currentLines) => [
      ...currentLines,
      { product_id: "", quantity: 1, unit_price: 0 },
    ]);
  }
  function updateLine(i: number, patch: Partial<Line>) {
    setLines((currentLines) =>
      currentLines.map((line, index) => (index === i ? { ...line, ...patch } : line)),
    );
  }
  function removeLine(i: number) {
    setLines((currentLines) => currentLines.filter((_, index) => index !== i));
  }

  function onProductChange(i: number, productId: string) {
    const p = products?.find((x) => x.id === productId);
    const currentCustomerId = customerId ?? selectedCustomer;
    const document = customers?.find((customer) => customer.id === currentCustomerId)?.cpf;
    updateLine(i, {
      product_id: productId,
      unit_price: p ? getProductPriceForDocument(p, document) : 0,
    });
  }

  function onCustomerChange(nextCustomerId: string) {
    setSelectedCustomer(nextCustomerId);
    const customer = customers?.find((item) => item.id === nextCustomerId);
    const document = customer?.cpf;
    setFreightLocation(customer ? formatCustomerAddress(customer) : "");
    setLines((currentLines) =>
      currentLines.map((line) => {
        const product = products?.find((item) => item.id === line.product_id);
        return product
          ? { ...line, unit_price: getProductPriceForDocument(product, document) }
          : line;
      }),
    );
  }

  async function submit() {
    const cust = customerId ?? selectedCustomer;
    const normalizedFreight = freightAmount.trim()
      ? Number(
          freightAmount.trim().includes(",")
            ? freightAmount.trim().replace(/\./g, "").replace(",", ".")
            : freightAmount.trim(),
        )
      : null;
    if (!cust) return toast.error("Selecione um cliente");
    if (lines.length === 0) return toast.error("Adicione ao menos um item");
    if (lines.some((l) => !l.product_id || l.quantity <= 0)) return toast.error("Itens inválidos");
    if (paymentPaid && !paymentMethod) {
      return toast.error("Informe a forma de pagamento para marcar o pedido como pago");
    }

    if (
      normalizedFreight !== null &&
      (!Number.isFinite(normalizedFreight) || normalizedFreight < 0)
    ) {
      return toast.error("Informe um valor de frete valido");
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data: order, error } = await supabase
        .from("orders")
        .insert({
          customer_id: cust,
          notes: notes || null,
          payment_method: paymentMethod || null,
          payment_paid: paymentPaid,
          freight_amount: normalizedFreight,
          freight_location: freightLocation.trim() || null,
          freight_notes: freightNotes.trim() || null,
          total: normalizedFreight ?? 0,
          created_by: user?.id ?? null,
        })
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
      setPaymentMethod("");
      setPaymentPaid(false);
      setFreightAmount("");
      setFreightLocation("");
      setFreightNotes("");
      onOpenChange(false);
      onCreated?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao criar pedido");
    } finally {
      setSaving(false);
    }
  }

  const itemsSubtotal = lines.reduce((sum, line) => sum + line.quantity * line.unit_price, 0);
  const parsedFreight = freightAmount.trim()
    ? Number(
        freightAmount.trim().includes(",")
          ? freightAmount.trim().replace(/\./g, "").replace(",", ".")
          : freightAmount.trim(),
      )
    : null;
  const total =
    itemsSubtotal +
    (parsedFreight !== null && Number.isFinite(parsedFreight) ? parsedFreight : 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Novo pedido</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {!customerId && (
            <div className="space-y-2">
              <Label>Cliente</Label>
              <Select value={selectedCustomer} onValueChange={onCustomerChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o cliente do pedido" />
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
          <section className="space-y-3 border-t pt-3">
            <div className="flex items-center justify-between">
              <Label>Itens do pedido</Label>
              <Button type="button" size="sm" variant="outline" onClick={addLine}>
                <Plus className="mr-1 size-3" /> Adicionar item
              </Button>
            </div>
            <div className="space-y-2">
              {lines.length > 0 && (
                <div className="hidden grid-cols-[minmax(0,1fr)_100px_130px_40px] gap-2 px-3 text-xs text-muted-foreground sm:grid">
                  <span>Produto</span>
                  <span>Quantidade</span>
                  <span>Valor unitario</span>
                  <span />
                </div>
              )}
              {lines.map((l, i) => {
                const p = products?.find((x) => x.id === l.product_id);
                const avail = p ? p.stock_qty - p.reserved_qty : 0;
                return (
                  <div
                    key={i}
                    className="grid gap-2 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_100px_130px_40px] sm:items-start"
                  >
                    <div className="min-w-0">
                      <Select value={l.product_id} onValueChange={(v) => onProductChange(i, v)}>
                        <SelectTrigger disabled={customersLoading}>
                          <SelectValue placeholder="Selecione o produto" />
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
                    <div>
                      <Input
                        type="number"
                        min={1}
                        placeholder="Qtd."
                        value={l.quantity}
                        onChange={(e) => updateLine(i, { quantity: Number(e.target.value) })}
                      />
                      {l.product_id && l.quantity > avail && (
                        <p className="mt-1 text-[11px] leading-tight text-warning">
                          Reserva {Math.max(0, avail)} e produz {l.quantity - Math.max(0, avail)}
                        </p>
                      )}
                    </div>
                    <div>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="Valor unit."
                        value={l.unit_price}
                        onChange={(e) => updateLine(i, { unit_price: Number(e.target.value) })}
                      />
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remover item"
                      className="justify-self-end text-destructive sm:justify-self-auto"
                      onClick={() => removeLine(i)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
              {lines.length === 0 && <p className="text-sm text-muted-foreground">Nenhum item.</p>}
            </div>
          </section>
          <section className="space-y-3 border-t pt-3">
            <Label className="font-medium">Detalhes</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="order-notes">Observacoes</Label>
                <Input
                  id="order-notes"
                  value={notes}
                  placeholder="Prazo ou observacao do cliente"
                  onChange={(event) => setNotes(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Forma de pagamento</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue placeholder="Nao informada" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {method}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border px-3 py-2">
              <div>
                <p className="text-sm font-medium">Pagamento recebido</p>
                <p className="text-xs text-muted-foreground">
                  {paymentPaid ? "Pedido marcado como pago" : "Pagamento pendente"}
                </p>
              </div>
              <Switch
                aria-label="Status do pagamento"
                checked={paymentPaid}
                onCheckedChange={setPaymentPaid}
              />
            </div>
          </section>
          <section className="space-y-3 border-t pt-3">
            <div className="flex items-baseline justify-between gap-3">
              <Label className="font-medium">Entrega</Label>
              <span className="text-xs text-muted-foreground">
                Obrigatoria apenas para concluir
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <div className="space-y-2">
                <Label htmlFor="order-freight-amount">Valor</Label>
                <Input
                  id="order-freight-amount"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={freightAmount}
                  onChange={(event) => setFreightAmount(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order-freight-location">Local de entrega</Label>
                <Input
                  id="order-freight-location"
                  placeholder="Endereco de entrega ou local de retirada"
                  value={freightLocation}
                  onChange={(event) => setFreightLocation(event.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="order-freight-notes">Observacao</Label>
                <Input
                  id="order-freight-notes"
                  placeholder="Ex.: entrega urbana ou retirada pelo cliente"
                  value={freightNotes}
                  onChange={(event) => setFreightNotes(event.target.value)}
                />
              </div>
            </div>
          </section>
          <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-muted-foreground">
                Itens {formatCurrency(itemsSubtotal)} + frete{" "}
                {parsedFreight !== null && Number.isFinite(parsedFreight)
                  ? formatCurrency(parsedFreight)
                  : "nao informado"}
              </p>
              <span className="text-lg font-semibold">Total: {formatCurrency(total)}</span>
            </div>
            <Button className="w-full sm:w-auto" onClick={submit} disabled={saving}>
              {saving ? "Salvando..." : "Criar pedido"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  formatCustomerAddress,
  hasAddressContext,
  normalizeFreightEstimate,
  type CustomerFormValues,
  type CustomerRow,
} from "@/lib/customer";

type CustomerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: CustomerRow | null;
  onSubmit: (values: CustomerFormValues) => Promise<boolean>;
};

type CustomerFormState = {
  name: string;
  phone: string;
  email: string;
  address_street: string;
  address_number: string;
  address_complement: string;
  address_neighborhood: string;
  address_city: string;
  address_state: string;
  address_postal_code: string;
  freight_estimate: string;
  freight_notes: string;
  notes: string;
};

const emptyForm: CustomerFormState = {
  name: "",
  phone: "",
  email: "",
  address_street: "",
  address_number: "",
  address_complement: "",
  address_neighborhood: "",
  address_city: "",
  address_state: "",
  address_postal_code: "",
  freight_estimate: "",
  freight_notes: "",
  notes: "",
};

function clean(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function CustomerDialog({ open, onOpenChange, customer, onSubmit }: CustomerDialogProps) {
  const editing = Boolean(customer);
  const [form, setForm] = useState<CustomerFormState>(emptyForm);
  const [nameError, setNameError] = useState("");
  const [freightError, setFreightError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      email: customer?.email ?? "",
      address_street: customer?.address_street ?? "",
      address_number: customer?.address_number ?? "",
      address_complement: customer?.address_complement ?? "",
      address_neighborhood: customer?.address_neighborhood ?? "",
      address_city: customer?.address_city ?? "",
      address_state: customer?.address_state ?? "",
      address_postal_code: customer?.address_postal_code ?? "",
      freight_estimate: customer?.freight_estimate ? String(Number(customer.freight_estimate)) : "",
      freight_notes: customer?.freight_notes ?? "",
      notes: customer?.notes ?? "",
    });
    setNameError("");
    setFreightError("");
  }, [customer, open]);

  const addressPreview = useMemo(() => formatCustomerAddress(form), [form]);

  function update<K extends keyof CustomerFormState>(key: K, value: CustomerFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) {
      setNameError("Informe o nome do cliente.");
      return;
    }

    const freightEstimate = normalizeFreightEstimate(form.freight_estimate);
    if (Number.isNaN(freightEstimate) || (freightEstimate !== null && freightEstimate <= 0)) {
      setFreightError("Informe um frete estimado maior que zero ou deixe o campo em branco.");
      return;
    }

    if (freightEstimate && !hasAddressContext(form) && !form.freight_notes.trim()) {
      setFreightError("Informe um endereco ou uma observacao para contextualizar o frete.");
      return;
    }

    setSaving(true);
    try {
      const saved = await onSubmit({
        name: form.name.trim(),
        phone: clean(form.phone),
        email: clean(form.email),
        address_street: clean(form.address_street),
        address_number: clean(form.address_number),
        address_complement: clean(form.address_complement),
        address_neighborhood: clean(form.address_neighborhood),
        address_city: clean(form.address_city),
        address_state: clean(form.address_state),
        address_postal_code: clean(form.address_postal_code),
        freight_estimate: freightEstimate,
        freight_notes: clean(form.freight_notes),
        notes: clean(form.notes),
      });
      if (saved) onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar cliente" : "Novo cliente"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="customer-name">Nome *</Label>
              <Input
                id="customer-name"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
              />
              {nameError && <p className="text-sm text-destructive">{nameError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer-phone">Telefone (WhatsApp)</Label>
              <Input
                id="customer-phone"
                placeholder="5511999999999"
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer-email">E-mail</Label>
              <Input
                id="customer-email"
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3 rounded-md border bg-muted/20 p-3">
            <Label className="text-sm font-medium">Endereco</Label>
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <Input
                placeholder="Rua / estrada / localidade"
                value={form.address_street}
                onChange={(event) => update("address_street", event.target.value)}
              />
              <Input
                placeholder="Numero"
                value={form.address_number}
                onChange={(event) => update("address_number", event.target.value)}
              />
            </div>
            <Input
              placeholder="Complemento"
              value={form.address_complement}
              onChange={(event) => update("address_complement", event.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Bairro"
                value={form.address_neighborhood}
                onChange={(event) => update("address_neighborhood", event.target.value)}
              />
              <Input
                placeholder="Cidade"
                value={form.address_city}
                onChange={(event) => update("address_city", event.target.value)}
              />
              <Input
                placeholder="UF"
                maxLength={2}
                value={form.address_state}
                onChange={(event) => update("address_state", event.target.value.toUpperCase())}
              />
            </div>
            <Input
              placeholder="CEP"
              value={form.address_postal_code}
              onChange={(event) => update("address_postal_code", event.target.value)}
            />
            {addressPreview && <p className="text-xs text-muted-foreground">{addressPreview}</p>}
          </div>

          <div className="space-y-3 rounded-md border bg-muted/20 p-3">
            <Label className="text-sm font-medium">Frete estimado</Label>
            <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
              <div className="space-y-2">
                <Label htmlFor="customer-freight">Valor</Label>
                <Input
                  id="customer-freight"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={form.freight_estimate}
                  onChange={(event) => {
                    setFreightError("");
                    update("freight_estimate", event.target.value);
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customer-freight-notes">Observacao do frete</Label>
                <Input
                  id="customer-freight-notes"
                  placeholder="Ex.: estimativa para entrega urbana"
                  value={form.freight_notes}
                  onChange={(event) => {
                    setFreightError("");
                    update("freight_notes", event.target.value);
                  }}
                />
              </div>
            </div>
            {freightError && <p className="text-sm text-destructive">{freightError}</p>}
            {form.freight_estimate && !hasAddressContext(form) && !form.freight_notes.trim() && (
              <p className="text-xs text-muted-foreground">
                Complete o endereco ou informe uma observacao para contextualizar o frete.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="customer-notes">Observacoes</Label>
            <Textarea
              id="customer-notes"
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              Salvar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

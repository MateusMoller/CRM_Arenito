import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { findWhatsappCustomerMatches, linkWhatsappCustomer } from "@/lib/whatsapp-customers";
import { formatWhatsappPhone } from "@/lib/whatsapp-format";

type CustomerMatch = {
  id: string;
  name: string;
  phone: string | null;
};

export function WhatsappCustomerLinker({
  open,
  onOpenChange,
  conversation,
  onLinked,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: { id: string; phone: string } | null;
  onLinked: () => void;
}) {
  const [customers, setCustomers] = useState<CustomerMatch[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !conversation) return;
    setLoading(true);
    findWhatsappCustomerMatches({ data: { conversationId: conversation.id } })
      .then((result) => setCustomers(result.customers ?? []))
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : "Nao foi possivel buscar clientes"),
      )
      .finally(() => setLoading(false));
  }, [open, conversation]);

  async function link(customerId: string) {
    if (!conversation) return;
    try {
      await linkWhatsappCustomer({ data: { conversationId: conversation.id, customerId } });
      toast.success("Cliente vinculado");
      onLinked();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nao foi possivel vincular cliente");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Vincular cliente existente</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {loading && <Card className="h-20 animate-pulse bg-muted" />}
          {!loading && customers.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum cliente encontrado com {formatWhatsappPhone(conversation?.phone)}.
            </p>
          )}
          {customers.map((customer) => (
            <Card key={customer.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{customer.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatWhatsappPhone(customer.phone)}
                </p>
              </div>
              <Button size="sm" onClick={() => link(customer.id)}>
                Vincular
              </Button>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

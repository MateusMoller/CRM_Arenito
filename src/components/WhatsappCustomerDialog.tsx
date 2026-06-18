import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCustomerFromWhatsapp } from "@/lib/whatsapp-customers";
import { formatWhatsappPhone } from "@/lib/whatsapp-format";

export function WhatsappCustomerDialog({
  open,
  onOpenChange,
  conversation,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: { id: string; phone: string; display_name?: string | null } | null;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && conversation) {
      setName(conversation.display_name || formatWhatsappPhone(conversation.phone) || "");
    }
  }, [open, conversation]);

  async function submit() {
    if (!conversation) return;
    setSaving(true);
    try {
      await createCustomerFromWhatsapp({ data: { conversationId: conversation.id, name } });
      toast.success("Cliente criado e vinculado");
      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nao foi possivel criar cliente");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Salvar contato como cliente</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Telefone WhatsApp</Label>
            <Input value={formatWhatsappPhone(conversation?.phone)} disabled />
          </div>
          <div className="space-y-2">
            <Label>Nome do cliente</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <Button className="w-full" disabled={saving || !name.trim()} onClick={submit}>
            {saving ? "Salvando..." : "Salvar cliente"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

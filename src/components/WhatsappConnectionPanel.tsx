import { RefreshCw, ShieldAlert, Unplug, Wifi, QrCode } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WHATSAPP_SESSION_STATUS_LABELS } from "@/lib/whatsapp-status";
import { disconnectWhatsappSession, startWhatsappQrConnection } from "@/lib/whatsapp-session";
import type { AppRole } from "@/lib/roles";
import { canManageWhatsappSession } from "@/lib/roles";

type SessionState = {
  session?: {
    status: string;
    last_error?: string | null;
    updated_at?: string | null;
  } | null;
  latestAttempt?: {
    qr_payload?: string | null;
    pairing_code?: string | null;
    expires_at?: string | null;
  } | null;
};

export function WhatsappConnectionPanel({
  state,
  role,
  onChanged,
}: {
  state?: SessionState;
  role: AppRole;
  onChanged: () => void;
}) {
  const status = state?.session?.status ?? "disconnected";
  const canManage = canManageWhatsappSession(role);
  const qrPayload = state?.latestAttempt?.qr_payload;
  const pairingCode = state?.latestAttempt?.pairing_code;
  const qrExpiresAt = state?.latestAttempt?.expires_at;
  const hasValidQrAttempt =
    Boolean(qrPayload || pairingCode) &&
    status !== "connected" &&
    (!qrExpiresAt || new Date(qrExpiresAt).getTime() > Date.now());

  async function start() {
    try {
      await startWhatsappQrConnection();
      toast.success("QR Code gerado");
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nao foi possivel gerar o QR Code");
    }
  }

  async function disconnect() {
    try {
      await disconnectWhatsappSession();
      toast.success("WhatsApp desconectado e historico local removido");
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nao foi possivel desconectar");
    }
  }

  return (
    <Card className="p-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Wifi className="size-4 text-muted-foreground" />
            <p className="font-medium">Conexao WhatsApp</p>
            <Badge variant={status === "connected" ? "default" : "secondary"}>
              {WHATSAPP_SESSION_STATUS_LABELS[status] ?? status}
            </Badge>
          </div>
          {state?.session?.last_error && (
            <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
              <ShieldAlert className="size-3" />
              {state.session.last_error}
            </p>
          )}
          {!canManage && (
            <p className="mt-1 text-xs text-muted-foreground">
              Apenas ADMIN pode conectar ou desconectar o WhatsApp.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onChanged}>
            <RefreshCw className="mr-1 size-4" />
            Atualizar
          </Button>
          {canManage && (
            <>
              <Button size="sm" onClick={start}>
                <QrCode className="mr-1 size-4" />
                Gerar QR
              </Button>
              <Button variant="outline" size="sm" onClick={disconnect}>
                <Unplug className="mr-1 size-4" />
                Desconectar
              </Button>
            </>
          )}
        </div>
      </div>

      {hasValidQrAttempt && (
        <div className="mt-3 grid gap-3 rounded-md border bg-muted/30 p-3 sm:grid-cols-[180px_1fr]">
          <div className="grid aspect-square place-items-center rounded-md bg-background p-2">
            {qrPayload?.startsWith("data:image") ? (
              <img
                src={qrPayload}
                alt="QR Code WhatsApp"
                className="h-full w-full object-contain"
              />
            ) : (
              <QrCode className="size-24 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0 text-sm">
            <p className="font-medium">Leia o QR Code no celular da empresa.</p>
            {pairingCode && (
              <p className="mt-2 text-muted-foreground">
                Codigo de pareamento:{" "}
                <span className="font-mono text-foreground">{pairingCode}</span>
              </p>
            )}
            {qrPayload && !qrPayload.startsWith("data:image") && (
              <p className="mt-2 break-all font-mono text-xs text-muted-foreground">{qrPayload}</p>
            )}
            {qrExpiresAt && (
              <p className="mt-2 text-xs text-muted-foreground">
                Expira em {new Date(qrExpiresAt).toLocaleTimeString("pt-BR")}
              </p>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

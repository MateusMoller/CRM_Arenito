import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  connectEvolutionInstance,
  fetchEvolutionConnectionState,
  getEvolutionInstanceName,
  logoutEvolutionInstance,
  mapEvolutionState,
} from "@/lib/evolution-api";

async function requireAdmin(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (data?.role !== "ADMIN") throw new Error("Apenas ADMIN pode gerenciar a sessao WhatsApp.");
}

async function ensureSession(userId?: string) {
  const instanceName = getEvolutionInstanceName();
  const { data: existing, error } = await supabaseAdmin
    .from("whatsapp_sessions")
    .select("*")
    .eq("instance_name", instanceName)
    .maybeSingle();
  if (error) throw error;
  if (existing) return existing;

  const { data, error: insertError } = await supabaseAdmin
    .from("whatsapp_sessions")
    .insert({
      instance_name: instanceName,
      status: "disconnected",
      updated_by: userId ?? null,
    })
    .select("*")
    .single();
  if (insertError) throw insertError;
  return data;
}

async function syncProviderState(userId?: string) {
  const session = await ensureSession(userId);
  try {
    const state = await fetchEvolutionConnectionState();
    const providerState =
      state.instance?.state ??
      state.instance?.status ??
      state.instance?.connectionStatus ??
      state.state ??
      state.status ??
      state.connectionStatus;
    const status = mapEvolutionState(providerState);
    const update = {
      status,
      connected_at: status === "connected" ? new Date().toISOString() : session.connected_at,
      disconnected_at:
        status === "disconnected" || status === "failed" ? new Date().toISOString() : null,
      last_error: null,
      updated_by: userId ?? null,
    };
    const { data, error } = await supabaseAdmin
      .from("whatsapp_sessions")
      .update(update)
      .eq("id", session.id)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao consultar WhatsApp";
    const { data } = await supabaseAdmin
      .from("whatsapp_sessions")
      .update({
        status: "failed",
        last_error: message,
        updated_by: userId ?? null,
      })
      .eq("id", session.id)
      .select("*")
      .single();
    return data ?? { ...session, status: "failed", last_error: message };
  }
}

export const getWhatsappSession = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const session = await syncProviderState(context.userId);
    const { data: latestAttempt } = await supabaseAdmin
      .from("whatsapp_qr_attempts")
      .select("*")
      .eq("session_id", session.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return { session, latestAttempt };
  });

export const startWhatsappQrConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context.userId);
    const session = await ensureSession(context.userId);
    await supabaseAdmin
      .from("whatsapp_qr_attempts")
      .update({ status: "cancelled" })
      .eq("session_id", session.id)
      .eq("status", "pending");

    const result = await connectEvolutionInstance();
    const qrPayload =
      result.qrcode?.base64 ?? result.base64 ?? result.qrcode?.code ?? result.code ?? null;
    const pairingCode = result.pairingCode ?? null;
    const count = result.qrcode?.count ?? result.count ?? 1;
    const expiresAt = new Date(Date.now() + 60_000).toISOString();

    const { data: attempt, error: attemptError } = await supabaseAdmin
      .from("whatsapp_qr_attempts")
      .insert({
        session_id: session.id,
        status: "pending",
        qr_payload: qrPayload,
        pairing_code: pairingCode,
        expires_at: expiresAt,
        attempt_count: count,
        created_by: context.userId,
      })
      .select("*")
      .single();
    if (attemptError) throw attemptError;

    const { data: updatedSession, error: sessionError } = await supabaseAdmin
      .from("whatsapp_sessions")
      .update({
        status: "qr_pending",
        last_qr_at: new Date().toISOString(),
        last_error: qrPayload || pairingCode ? null : "Provider nao retornou QR Code.",
        updated_by: context.userId,
      })
      .eq("id", session.id)
      .select("*")
      .single();
    if (sessionError) throw sessionError;

    return { session: updatedSession, latestAttempt: attempt };
  });

export const disconnectWhatsappSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context.userId);
    const session = await ensureSession(context.userId);
    try {
      await logoutEvolutionInstance();
    } catch {
      // Keep local session state authoritative for the UI even if provider logout is already closed.
    }
    const { data, error } = await supabaseAdmin
      .from("whatsapp_sessions")
      .update({
        status: "disconnected",
        disconnected_at: new Date().toISOString(),
        last_error: null,
        updated_by: context.userId,
      })
      .eq("id", session.id)
      .select("*")
      .single();
    if (error) throw error;
    await supabaseAdmin
      .from("whatsapp_qr_attempts")
      .update({ status: "cancelled" })
      .eq("session_id", session.id)
      .eq("status", "pending");
    return { session: data, latestAttempt: null };
  });

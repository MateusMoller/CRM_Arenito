import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  connectEvolutionInstance,
  fetchEvolutionConnectionState,
  getEvolutionInstanceName,
  logoutEvolutionInstance,
  mapEvolutionState,
} from "@/lib/evolution-api";

type AuthenticatedSupabase = SupabaseClient<Database>;
type WhatsappSessionStatus = Database["public"]["Enums"]["whatsapp_session_status"];

async function getUserProfileId(db: AuthenticatedSupabase, userId: string) {
  const { data, error } = await db
    .from("profiles")
    .select("id")
    .or(`id.eq.${userId},user_id.eq.${userId}`)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

async function requireAdmin(db: AuthenticatedSupabase, userId: string) {
  const { data, error } = await db
    .from("profiles")
    .select("id, role")
    .or(`id.eq.${userId},user_id.eq.${userId}`)
    .maybeSingle();
  if (error) throw error;
  if (data?.role !== "ADMIN") throw new Error("Apenas ADMIN pode gerenciar a sessao WhatsApp.");
  return data.id;
}

function makeDisconnectedSession(instanceName: string) {
  return {
    id: "",
    instance_name: instanceName,
    status: "disconnected" as const,
    phone: null,
    provider: process.env.BAILEYS_API_URL ? "baileys_gateway" : "evolution_api",
    connected_at: null,
    disconnected_at: null,
    last_error: null,
    last_qr_at: null,
    updated_by: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

async function getExistingSession(db: AuthenticatedSupabase) {
  const instanceName = getEvolutionInstanceName();
  const { data, error } = await db
    .from("whatsapp_sessions")
    .select("*")
    .eq("instance_name", instanceName)
    .maybeSingle();
  if (error) throw error;
  return data ?? makeDisconnectedSession(instanceName);
}

async function ensureSession(db: AuthenticatedSupabase, profileId?: string | null) {
  const instanceName = getEvolutionInstanceName();
  const { data: existing, error } = await db
    .from("whatsapp_sessions")
    .select("*")
    .eq("instance_name", instanceName)
    .maybeSingle();
  if (error) throw error;
  if (existing) return existing;

  const { data, error: insertError } = await db
    .from("whatsapp_sessions")
    .insert({
      instance_name: instanceName,
      status: "disconnected",
      provider: process.env.BAILEYS_API_URL ? "baileys_gateway" : "evolution_api",
      updated_by: profileId ?? null,
    })
    .select("*")
    .single();
  if (insertError) throw insertError;
  return data;
}

async function syncProviderState(db: AuthenticatedSupabase, userId?: string) {
  const profileId = userId ? await getUserProfileId(db, userId) : null;
  const session = await ensureSession(db, profileId);
  try {
    const state = await fetchEvolutionConnectionState();
    const providerState =
      state.instance?.state ??
      state.instance?.status ??
      state.instance?.connectionStatus ??
      state.state ??
      state.status ??
      state.connectionStatus;
    let status: WhatsappSessionStatus = mapEvolutionState(providerState);
    if (status !== "connected") {
      const { data: pendingAttempt } = await db
        .from("whatsapp_qr_attempts")
        .select("id, expires_at, qr_payload, pairing_code")
        .eq("session_id", session.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const hasValidQrAttempt =
        pendingAttempt &&
        (pendingAttempt.qr_payload || pendingAttempt.pairing_code) &&
        (!pendingAttempt.expires_at || new Date(pendingAttempt.expires_at).getTime() > Date.now());
      if (hasValidQrAttempt) status = "qr_pending";
    }
    const { data, error } = await db
      .from("whatsapp_sessions")
      .update({
        status,
        connected_at: status === "connected" ? new Date().toISOString() : session.connected_at,
        disconnected_at:
          status === "disconnected" || status === "failed" ? new Date().toISOString() : null,
        last_error: null,
        updated_by: profileId,
      })
      .eq("id", session.id)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao consultar WhatsApp";
    const { data } = await db
      .from("whatsapp_sessions")
      .update({
        status: "failed",
        last_error: message,
        updated_by: profileId,
      })
      .eq("id", session.id)
      .select("*")
      .single();
    return data ?? { ...session, status: "failed" as const, last_error: message };
  }
}

export const getWhatsappSession = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return getWhatsappSessionForUser(context.supabase, context.userId);
  });

export async function getWhatsappSessionForUser(db: AuthenticatedSupabase, userId: string) {
  const session = await syncProviderState(db, userId);
  const { data: latestAttempt } = session.id
    ? await db
        .from("whatsapp_qr_attempts")
        .select("*")
        .eq("session_id", session.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };
  return { session, latestAttempt };
}

export const startWhatsappQrConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const profileId = await requireAdmin(context.supabase, context.userId);
    const session = await ensureSession(context.supabase, profileId);
    await context.supabase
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

    const { data: attempt, error: attemptError } = await context.supabase
      .from("whatsapp_qr_attempts")
      .insert({
        session_id: session.id,
        status: "pending",
        qr_payload: qrPayload,
        pairing_code: pairingCode,
        expires_at: expiresAt,
        attempt_count: count,
        created_by: profileId,
      })
      .select("*")
      .single();
    if (attemptError) throw attemptError;

    const { data: updatedSession, error: sessionError } = await context.supabase
      .from("whatsapp_sessions")
      .update({
        status: "qr_pending",
        last_qr_at: new Date().toISOString(),
        last_error: qrPayload || pairingCode ? null : "Provider nao retornou QR Code.",
        updated_by: profileId,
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
    const profileId = await requireAdmin(context.supabase, context.userId);
    const session = await ensureSession(context.supabase, profileId);
    try {
      await logoutEvolutionInstance();
    } catch {
      // Keep local session state authoritative for the UI even if provider logout is already closed.
    }

    const { count: deletedConversations, error: deleteConversationsError } = await context.supabase
      .from("conversations")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    if (deleteConversationsError) throw deleteConversationsError;

    const { error: deleteAttemptsError } = await context.supabase
      .from("whatsapp_qr_attempts")
      .delete()
      .eq("session_id", session.id);
    if (deleteAttemptsError) throw deleteAttemptsError;

    const { data, error } = await context.supabase
      .from("whatsapp_sessions")
      .update({
        status: "disconnected",
        connected_at: null,
        disconnected_at: new Date().toISOString(),
        last_qr_at: null,
        last_error: null,
        phone: null,
        updated_by: profileId,
      })
      .eq("id", session.id)
      .select("*")
      .single();
    if (error) throw error;
    return { session: data, latestAttempt: null, deletedConversations: deletedConversations ?? 0 };
  });

export async function refreshWhatsappProviderState(db: AuthenticatedSupabase, userId: string) {
  await requireAdmin(db, userId);
  return syncProviderState(db, userId);
}

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];

export const ADMIN_ROLE: AppRole = "ADMIN";
export const COLLABORATOR_ROLE: AppRole = "Colaborador";

export function isAdminRole(role: AppRole | null | undefined) {
  return role === ADMIN_ROLE;
}

export function canCreateProductionOrder(role: AppRole | null | undefined) {
  return role === ADMIN_ROLE || role === COLLABORATOR_ROLE;
}

export function canCompleteProductionOrder(role: AppRole | null | undefined) {
  return isAdminRole(role);
}

export function canMoveProductionStage(role: AppRole | null | undefined) {
  return role === ADMIN_ROLE || role === COLLABORATOR_ROLE;
}

export function canAffectStock(role: AppRole | null | undefined) {
  return isAdminRole(role);
}

export function canManageWhatsappSession(role: AppRole | null | undefined) {
  return isAdminRole(role);
}

export function canViewWhatsappConversations(role: AppRole | null | undefined) {
  return role === ADMIN_ROLE || role === COLLABORATOR_ROLE;
}

export function canSendWhatsappMessages(role: AppRole | null | undefined) {
  return role === ADMIN_ROLE || role === COLLABORATOR_ROLE;
}

export function canCreateWhatsappCustomer(role: AppRole | null | undefined) {
  return role === ADMIN_ROLE || role === COLLABORATOR_ROLE;
}

export function canLinkWhatsappCustomer(role: AppRole | null | undefined) {
  return role === ADMIN_ROLE || role === COLLABORATOR_ROLE;
}

export async function getCurrentUserRole(): Promise<AppRole> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return COLLABORATOR_ROLE;

  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .or(`id.eq.${userData.user.id},user_id.eq.${userData.user.id}`)
    .maybeSingle();

  if (error || !data?.role) return COLLABORATOR_ROLE;
  return data.role;
}

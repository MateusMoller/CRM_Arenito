import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type CustomerRow = Tables<"customers">;
export type CustomerFormValues = TablesInsert<"customers">;

export function formatCustomerAddress(customer: Partial<CustomerRow>) {
  const line1 = [customer.address_street, customer.address_number].filter(Boolean).join(", ");
  const line2 = [customer.address_neighborhood, customer.address_city, customer.address_state]
    .filter(Boolean)
    .join(" - ");
  const line3 = customer.address_postal_code ? `CEP ${customer.address_postal_code}` : "";
  return [line1, customer.address_complement, line2, line3].filter(Boolean).join(" | ");
}

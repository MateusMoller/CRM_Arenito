export const PAYMENT_METHODS = [
  "Pix",
  "Dinheiro",
  "Cartao de credito",
  "Cartao de debito",
  "Boleto",
  "Transferencia",
  "Outro",
] as const;

export function formatPaymentMethod(value: string | null | undefined) {
  return value || "Forma nao informada";
}

export function formatPaymentStatus(paid: boolean | null | undefined) {
  return paid ? "Pago" : "Pendente";
}

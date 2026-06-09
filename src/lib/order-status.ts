export const ORDER_STATUSES = [
  "em_espera",
  "preparando",
  "produzindo",
  "pronto",
  "entregue",
  "cancelado",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  em_espera: "Em espera",
  preparando: "Preparando",
  produzindo: "Produzindo",
  pronto: "Pronto",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const KANBAN_COLUMNS: OrderStatus[] = ["em_espera", "preparando", "produzindo", "pronto"];

export const STATUS_COLORS: Record<OrderStatus, string> = {
  em_espera: "bg-muted text-muted-foreground",
  preparando: "bg-warning/20 text-warning-foreground border border-warning/30",
  produzindo: "bg-primary/15 text-primary",
  pronto: "bg-success/20 text-success-foreground border border-success/30",
  entregue: "bg-success text-success-foreground",
  cancelado: "bg-destructive/15 text-destructive",
};

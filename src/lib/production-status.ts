export const PRODUCTION_STAGES = ["planejado", "em_producao", "acabamento", "pronto"] as const;
export const PRODUCTION_STATUSES = [
  "draft",
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
] as const;

export type ProductionStage = (typeof PRODUCTION_STAGES)[number];
export type ProductionStatus = (typeof PRODUCTION_STATUSES)[number];

export const PRODUCTION_STAGE_LABELS: Record<ProductionStage, string> = {
  planejado: "Planejado",
  em_producao: "Em producao",
  acabamento: "Acabamento",
  pronto: "Pronto",
};

export const PRODUCTION_STATUS_LABELS: Record<ProductionStatus, string> = {
  draft: "Rascunho",
  scheduled: "Agendado",
  in_progress: "Em andamento",
  completed: "Concluido",
  cancelled: "Cancelado",
};

export function nextProductionStage(current: ProductionStage, dir: 1 | -1) {
  const index = PRODUCTION_STAGES.indexOf(current);
  const next = index + dir;
  if (index < 0 || next < 0 || next >= PRODUCTION_STAGES.length) return null;
  return PRODUCTION_STAGES[next];
}

export function statusForStage(stage: ProductionStage): ProductionStatus {
  if (stage === "planejado") return "scheduled";
  if (stage === "pronto") return "in_progress";
  return "in_progress";
}

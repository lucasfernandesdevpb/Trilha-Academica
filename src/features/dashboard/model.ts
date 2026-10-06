import type { GradeBin, Indicators, TermId } from "@/core/domain";

/**
 * Modelo do painel: transforma indicadores em dados de gráfico + tabela equivalente.
 * Puro (sem React) para ser testável; os componentes só desenham.
 */

export interface EvolutionModel {
  readonly terms: readonly TermId[];
  /** Média ponderada do período. */
  readonly average: readonly (number | null)[];
  /** CRA acumulado ESTIMADO (série tracejada). */
  readonly cumulative: readonly (number | null)[];
}

/** Só períodos com notas finais entram na evolução (os demais não têm o que mostrar). */
export function buildEvolution(byTerm: Indicators["byTerm"]): EvolutionModel {
  const withGrades = byTerm.filter((t) => t.weightedAverage.status === "found");
  return {
    terms: withGrades.map((t) => t.term),
    average: withGrades.map((t) => (t.weightedAverage.status === "found" ? t.weightedAverage.value : null)),
    cumulative: withGrades.map((t) =>
      t.cumulativeCraEstimate.status === "found" ? t.cumulativeCraEstimate.value : null,
    ),
  };
}

export interface OutcomesModel {
  readonly terms: readonly TermId[];
  readonly approved: readonly number[];
  readonly failed: readonly number[];
  readonly locked: readonly number[];
  /** Carga horária aprovada no período (só na tabela equivalente). */
  readonly approvedHours: readonly number[];
}

/** Resultados por período (aprovações, reprovações, trancamentos); períodos sem nenhum ficam de fora. */
export function buildOutcomes(byTerm: Indicators["byTerm"]): OutcomesModel {
  const rows = byTerm.filter((t) => t.approved + t.failed + t.locked > 0);
  return {
    terms: rows.map((t) => t.term),
    approved: rows.map((t) => t.approved),
    failed: rows.map((t) => t.failed),
    locked: rows.map((t) => t.locked),
    approvedHours: rows.map((t) => t.approvedWorkloadHours),
  };
}

/** Rótulo da faixa de notas: "0–1", …, "9–10". */
export const binLabel = (bin: GradeBin) => `${bin.from}–${bin.to}`;

export const totalGraded = (bins: readonly GradeBin[]) => bins.reduce((s, b) => s + b.count, 0);

/** Faixa com mais notas (empate: a de notas mais altas). `null` se não há notas. */
export function modalBin(bins: readonly GradeBin[]): GradeBin | null {
  if (totalGraded(bins) === 0) return null;
  return bins.reduce((best, b) => (b.count >= best.count ? b : best));
}

/** Gravidade do medidor de progresso não existe aqui: progresso não é "bom/ruim", é andamento. */
export function progressParts(indicators: Indicators): { completed: number; pending: number; required: number } | null {
  const { required, completed, pending } = indicators.workload;
  if (required.status !== "found" || completed.status !== "found") return null;
  return {
    required: required.value.value,
    completed: completed.value.value,
    pending:
      pending.status === "found" ? pending.value.value : Math.max(0, required.value.value - completed.value.value),
  };
}

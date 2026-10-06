import type { Indicators, PaceStatus, TrendDirection } from "@/core/domain";
import { formatDecimal, formatSigned, plural } from "@/lib/format";

/**
 * Frases descritivas (factuais, sem julgamento) dos indicadores. Avaliações e sugestões
 * ficam em core/recommendations. Mantidas fora dos componentes para teste.
 */

/** Concorda com "médias" (plural feminino). */
export const TREND_LABEL: Record<TrendDirection, string> = {
  up: "em alta",
  down: "em queda",
  stable: "estáveis",
};

/** "1,5 ponto", "2,1 pontos": a concordância segue a parte inteira. */
export const points = (value: number, digits = 1) =>
  `${formatDecimal(value, digits)} ${Math.floor(Math.abs(value)) >= 2 ? "pontos" : "ponto"}`;

export function describeTrend(trend: Indicators["trend"]): string {
  if (trend.status !== "found") return `Tendência não calculada: ${trend.reason}.`;
  const { direction, slopePerTerm, termsConsidered, earlyAverage, recentAverage, windowSize } = trend.value;
  const window = windowSize === 1 ? "no primeiro período" : `nos ${windowSize} primeiros períodos`;
  const recent = windowSize === 1 ? "no último" : `nos ${windowSize} últimos`;
  return `Médias por período ${TREND_LABEL[direction]} (${formatSigned(slopePerTerm)} ponto por período, em média, ao longo de ${plural(termsConsidered, "período", "períodos")}): média ${formatDecimal(earlyAverage, 2)} ${window} e ${formatDecimal(recentAverage, 2)} ${recent}.`;
}

export const PACE_LABEL: Record<PaceStatus, string> = {
  within_regular: "dentro do prazo mínimo do curso",
  within_max: "depois do prazo mínimo, mas dentro do prazo máximo",
  beyond_max: "depois do prazo máximo do curso",
  unknown: "sem prazos do curso para comparar",
};

export function describePace(pace: Indicators["pace"]): string {
  if (pace.status !== "found") return `Ritmo não estimado: ${pace.reason}.`;
  const p = pace.value.value;
  const limits =
    p.minPeriods !== undefined && p.maxPeriods !== undefined ? ` (mínimo ${p.minPeriods}, máximo ${p.maxPeriods})` : "";
  if (p.projectedRemainingPeriods === 0) return `A carga horária exigida já está integralizada.`;
  return `Mantendo o ritmo atual, a conclusão seria por volta do ${p.projectedFinalPeriod}º período — ${PACE_LABEL[p.status]}${limits}.`;
}

export function describeCraConsistency(c: Indicators["craConsistency"]): string | null {
  if (c.status !== "found" || Math.abs(c.value.difference) < 0.01) return null;
  const { recalculated, official } = c.value;
  return `Recalculando pela regra ${c.value.rule.source === "document" ? "impressa no histórico" : "genérica"}, chegamos a ${formatDecimal(recalculated, 2)}, e não a ${formatDecimal(official, 2)}: o SIGAA usa critérios que não aparecem no documento. Por isso, o CRA acumulado por período é apenas aproximado.`;
}

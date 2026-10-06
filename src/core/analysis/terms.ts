import {
  compareTerms,
  found,
  missing,
  parseTermId,
  type Discipline,
  type Field,
  type TermDrop,
  type TermId,
  type TermPerformance,
  type Trend,
  type CraRule,
} from "../domain";
import { ANALYSIS_PARAMS } from "./constants";
import { estimateCra } from "./cra";
import { FAILED_STATUSES, gradedAttempts, mean, round, weightedMean } from "./grades";

const termOf = (d: Discipline): TermId | null => (d.term.status === "found" ? d.term.value : null);

/** Desempenho por período letivo, em ordem cronológica. */
export function performanceByTerm(disciplines: readonly Discipline[], craRule: CraRule): TermPerformance[] {
  const terms = [...new Set(disciplines.map(termOf).filter((t): t is TermId => t !== null))]
    .map((id) => parseTermId(id)!)
    .sort(compareTerms)
    .map((t) => t.id);

  return terms.map((term) => {
    const inTerm = disciplines.filter((d) => termOf(d) === term);
    const graded = gradedAttempts(inTerm);
    const avg = mean(graded.map((g) => g.grade));
    const wavg = weightedMean(graded.map((g) => ({ value: g.grade, weight: g.hours })));
    // CRA acumulado: tudo até este período (inclusive), com a mesma regra da estimativa.
    const upToTerm = disciplines.filter((d) => {
      const t = termOf(d);
      return t !== null && compareTerms(parseTermId(t)!, parseTermId(term)!) <= 0;
    });
    const cumulative = estimateCra(upToTerm, craRule);
    return {
      term,
      averageGrade: avg === null ? missing("sem notas finais no período") : found(round(avg, 2)),
      weightedAverage: wavg === null ? missing("sem notas finais no período") : found(round(wavg, 2)),
      cumulativeCraEstimate: cumulative === null ? missing("sem notas até este período") : found(round(cumulative, 2)),
      attempts: inTerm.filter((d) => d.status === "approved" || FAILED_STATUSES.has(d.status)).length,
      approved: inTerm.filter((d) => d.status === "approved").length,
      failed: inTerm.filter((d) => FAILED_STATUSES.has(d.status)).length,
      locked: inTerm.filter((d) => d.status === "locked").length,
      inProgress: inTerm.filter((d) => d.status === "in_progress").length,
      approvedWorkloadHours: inTerm
        .filter((d) => d.status === "approved" && d.workloadHours.status === "found")
        .reduce((s, d) => s + (d.workloadHours.status === "found" ? d.workloadHours.value : 0), 0),
    };
  });
}

/** Inclinação da reta de mínimos quadrados de y em função do índice (0, 1, 2, ...). */
export function slope(values: readonly number[]): number {
  const n = values.length;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  values.forEach((y, x) => {
    num += (x - xMean) * (y - yMean);
    den += (x - xMean) ** 2;
  });
  return den === 0 ? 0 : num / den;
}

const averagesOf = (byTerm: readonly TermPerformance[]) =>
  byTerm.flatMap((t) =>
    t.weightedAverage.status === "found" ? [{ term: t.term, value: t.weightedAverage.value }] : [],
  );

/**
 * Tendência das médias ponderadas por período (reta de mínimos quadrados).
 * Requer ao menos `minTermsForTrend` períodos com notas.
 */
export function gradeTrend(byTerm: readonly TermPerformance[]): Field<Trend> {
  const points = averagesOf(byTerm);
  if (points.length < ANALYSIS_PARAMS.minTermsForTrend) {
    return missing(`são necessários ao menos ${ANALYSIS_PARAMS.minTermsForTrend} períodos com notas`);
  }
  // Classifica pelo MESMO valor exibido (2 casas): evita "em alta: +0,15" com faixa estável de ±0,15.
  const s = round(slope(points.map((p) => p.value)), 2);
  const direction =
    s > ANALYSIS_PARAMS.stableSlopeBand ? "up" : s < -ANALYSIS_PARAMS.stableSlopeBand ? "down" : "stable";
  const windowSize = Math.max(1, Math.ceil(points.length / 3));
  const avg = (xs: typeof points) => round(xs.reduce((sum, p) => sum + p.value, 0) / xs.length, 2);
  return found({
    direction,
    slopePerTerm: s,
    termsConsidered: points.length,
    earlyAverage: avg(points.slice(0, windowSize)),
    recentAverage: avg(points.slice(-windowSize)),
    windowSize,
  });
}

/** Quedas significativas da média ponderada entre períodos consecutivos (com notas). */
export function significantDrops(byTerm: readonly TermPerformance[]): TermDrop[] {
  const points = averagesOf(byTerm);
  const drops: TermDrop[] = [];
  for (let i = 1; i < points.length; i++) {
    const drop = round(points[i - 1]!.value - points[i]!.value, 2);
    if (drop >= ANALYSIS_PARAMS.significantDrop) drops.push({ from: points[i - 1]!.term, to: points[i]!.term, drop });
  }
  return drops;
}

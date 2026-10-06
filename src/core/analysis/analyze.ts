import { found, missing, type AcademicHistory, type AnalysisResult, type Indicators, type Metric } from "../domain";
import { countStatuses } from "./counts";
import { gradeDistribution } from "./distribution";
import { craConsistency, craRuleOf, resolveCra } from "./cra";
import { gradedAttempts, mean, round, weightedMean } from "./grades";
import { bestAndWorst, difficulties } from "./highlights";
import { assess } from "../recommendations/recommend";
import { estimatePace } from "./pace";
import { gradeTrend, performanceByTerm, significantDrops } from "./terms";
import { courseProgress, workloadMetrics } from "./workload";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Calcula todos os indicadores a partir do histórico interpretado. Função pura. */
export function computeIndicators(history: AcademicHistory): Indicators {
  const { disciplines } = history;
  const counts = countStatuses(disciplines);
  const graded = gradedAttempts(disciplines);

  const avg = mean(graded.map((g) => g.grade));
  const wavg = weightedMean(graded.map((g) => ({ value: g.grade, weight: g.hours })));
  const averageGrade: Metric =
    avg === null
      ? missing("nenhuma disciplina com nota final")
      : found({
          value: round(avg, 2),
          provenance: "calculated",
          basis: `Média simples de ${plural(graded.length, "nota final", "notas finais")} (aprovações e reprovações, incluindo repetições).`,
        });
  const weightedAverage: Metric =
    wavg === null
      ? missing("nenhuma disciplina com nota e carga horária")
      : found({
          value: round(wavg, 2),
          provenance: "calculated",
          basis: "Média das notas finais ponderada pela carga horária de cada disciplina.",
        });

  const rate = (numerator: number, one: string, many: string): Metric =>
    counts.attempts === 0
      ? missing("nenhuma disciplina com resultado final")
      : found({
          value: numerator / counts.attempts,
          provenance: "calculated",
          basis: `${plural(numerator, one, many)} em ${plural(counts.attempts, "disciplina com resultado final", "disciplinas com resultado final")}.`,
        });

  const workload = workloadMetrics(history);
  const craRule = craRuleOf(history);
  const byTerm = performanceByTerm(disciplines, craRule);
  const { best, worst } = bestAndWorst(disciplines);

  return {
    cra: resolveCra(history),
    craConsistency: craConsistency(history),
    counts,
    averageGrade,
    weightedAverage,
    approvalRate: rate(counts.approved, "aprovação", "aprovações"),
    failureRate: rate(counts.failed, "reprovação", "reprovações"),
    workload,
    courseProgress: courseProgress(workload),
    gradeDistribution: gradeDistribution(disciplines),
    best,
    worst,
    byTerm,
    trend: gradeTrend(byTerm),
    drops: significantDrops(byTerm),
    difficulties: difficulties(disciplines),
    pace: estimatePace(history, workload),
  };
}

export function analyzeHistory(history: AcademicHistory, now: Date = new Date()): AnalysisResult {
  const indicators = computeIndicators(history);
  return { history, indicators, ...assess(history, indicators), generatedAt: now.toISOString() };
}

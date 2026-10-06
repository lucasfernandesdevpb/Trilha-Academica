import {
  found,
  missing,
  type AcademicHistory,
  type Indicators,
  type Metric,
  type Pace,
  type PaceStatus,
} from "../domain";

/**
 * Ritmo de integralização (ESTIMATIVA). Supõe que o aluno manterá a média de horas
 * integralizadas por período concluído. Não considera oferta de disciplinas, pré-requisitos
 * ou regras de estágio/TCC — por isso é sempre rotulado como estimativa.
 */
export function estimatePace(history: AcademicHistory, workload: Indicators["workload"]): Metric<Pace> {
  const progress = history.course.periodProgress;
  const { completed, pending } = workload;
  if (progress.status !== "found") return missing("o histórico não informa o período atual");
  if (completed.status !== "found" || pending.status !== "found")
    return missing("requer carga horária integralizada e pendente");

  const hasInProgress = history.disciplines.some((d) => d.status === "in_progress");
  const completedPeriods = Math.max(0, progress.value.current - (hasInProgress ? 1 : 0));
  if (completedPeriods === 0 || completed.value.value <= 0)
    return missing("ainda não há períodos concluídos para medir o ritmo");

  const hoursPerPeriod = completed.value.value / completedPeriods;
  const remaining = pending.value.value <= 0 ? 0 : Math.ceil(pending.value.value / hoursPerPeriod);
  const projectedFinalPeriod = completedPeriods + remaining;
  const { min, max } = progress.value;

  let status: PaceStatus = "unknown";
  if (max !== undefined && projectedFinalPeriod > max) status = "beyond_max";
  else if (min !== undefined && projectedFinalPeriod <= min) status = "within_regular";
  else if (max !== undefined) status = "within_max";

  return found({
    value: {
      currentPeriod: progress.value.current,
      completedPeriods,
      ...(min !== undefined ? { minPeriods: min } : {}),
      ...(max !== undefined ? { maxPeriods: max } : {}),
      hoursPerPeriod: Math.round(hoursPerPeriod),
      projectedRemainingPeriods: remaining,
      projectedFinalPeriod,
      status,
    },
    provenance: "estimated",
    basis: `Média de ${Math.round(hoursPerPeriod)} h integralizadas por período em ${completedPeriods} ${completedPeriods === 1 ? "período concluído" : "períodos concluídos"}; mantendo esse ritmo, ${remaining === 1 ? "faltaria cerca de 1 período" : `faltariam cerca de ${remaining} períodos`}. Não considera pré-requisitos, oferta de turmas nem regras de estágio/TCC.`,
  });
}

import { found, missing, type AcademicHistory, type Indicators, type Metric } from "../domain";
import { sumCompletedWorkload } from "../parsing/consistency";

const fmt = (h: number) => `${h.toLocaleString("pt-BR")} h`;

/**
 * Carga horária: prioriza os TOTAIS OFICIAIS do histórico. Sem eles, calcula o que for
 * possível a partir das disciplinas (com a regra explícita no `basis`).
 */
export function workloadMetrics(history: AcademicHistory): Indicators["workload"] {
  const { required, completed, pending } = history.workload;

  const requiredMetric: Metric =
    required.status === "found"
      ? found({ value: required.value, provenance: "official", basis: "Carga horária exigida informada no histórico." })
      : missing("o histórico não informa a carga horária exigida pelo curso");

  const hasHours = history.disciplines.some((d) => d.workloadHours.status === "found");
  const completedMetric: Metric =
    completed.status === "found"
      ? found({
          value: completed.value,
          provenance: "official",
          basis: "Carga horária integralizada informada no histórico.",
        })
      : hasHours
        ? found({
            value: sumCompletedWorkload(history.disciplines),
            provenance: "calculated",
            basis:
              "Soma da carga horária das disciplinas aprovadas e dispensadas (sem contar equivalentes e extracurriculares).",
          })
        : missing("o histórico não informa carga horária");

  let pendingMetric: Metric;
  if (pending.status === "found") {
    pendingMetric = found({
      value: pending.value,
      provenance: "official",
      basis: "Carga horária pendente informada no histórico.",
    });
  } else if (requiredMetric.status === "found" && completedMetric.status === "found") {
    const value = Math.max(0, requiredMetric.value.value - completedMetric.value.value);
    pendingMetric = found({
      value,
      provenance: "calculated",
      basis: `Exigida (${fmt(requiredMetric.value.value)}) menos integralizada (${fmt(completedMetric.value.value)}).`,
    });
  } else {
    pendingMetric = missing("não é possível calcular sem a carga horária exigida");
  }
  return { required: requiredMetric, completed: completedMetric, pending: pendingMetric };
}

/** Progresso no curso = integralizada / exigida (limitado a 100%). */
export function courseProgress(workload: Indicators["workload"]): Metric {
  const { required, completed } = workload;
  if (required.status !== "found" || completed.status !== "found" || required.value.value <= 0) {
    return missing("requer carga horária exigida e integralizada");
  }
  const official = required.value.provenance === "official" && completed.value.provenance === "official";
  return found({
    value: Math.min(1, completed.value.value / required.value.value),
    provenance: official ? "calculated" : completed.value.provenance,
    basis: `${fmt(completed.value.value)} integralizadas de ${fmt(required.value.value)} exigidas${official ? " (totais oficiais do histórico)" : ""}.`,
  });
}

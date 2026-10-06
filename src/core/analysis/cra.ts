import {
  found,
  missing,
  type AcademicHistory,
  type CraConsistency,
  type CraRule,
  type CraValue,
  type Discipline,
  type Field,
} from "../domain";
import { round, weightedMean } from "./grades";

/** Regra usada quando o histórico não descreve a sua. Sempre rotulada como estimativa. */
export const GENERIC_CRA_RULE: CraRule = {
  formula: "CRA ≈ Σ(nota × carga horária) / Σ(carga horária), nas disciplinas aprovadas e reprovadas com nota",
  statuses: ["approved", "failed_grade", "failed_attendance", "failed_both"],
  weight: "workload",
  source: "generic",
};

/**
 * Aplica uma regra de CRA às disciplinas. Disciplinas sem nota ou sem peso não entram
 * (não há como multiplicá-las). Retorna `null` se nada puder ser considerado.
 */
export function estimateCra(disciplines: readonly Discipline[], rule: CraRule): number | null {
  const items = disciplines.flatMap((d) => {
    if (!rule.statuses.includes(d.status) || d.grade.status !== "found") return [];
    const weight = rule.weight === "credits" ? d.credits : d.workloadHours;
    return weight.status === "found" ? [{ value: d.grade.value, weight: weight.value }] : [];
  });
  const value = weightedMean(items);
  return value === null ? null : round(value, 4);
}

export const craRuleOf = (history: AcademicHistory): CraRule =>
  history.officialIndices.craRule.status === "found" ? history.officialIndices.craRule.value : GENERIC_CRA_RULE;

/**
 * CRA para exibição: o OFICIAL sempre que existir. Só sem ele há estimativa — com a regra
 * explícita e procedência "estimated" (a interface nunca a apresenta como oficial).
 */
export function resolveCra(history: AcademicHistory): Field<CraValue> {
  const official = history.officialIndices.cra;
  if (official.status === "found") {
    const decimals = /[.,](\d+)\s*$/.exec(official.raw ?? "")?.[1]?.length;
    return found({ value: official.value, provenance: "official", ...(decimals !== undefined ? { decimals } : {}) });
  }
  const rule = craRuleOf(history);
  const estimate = estimateCra(history.disciplines, rule);
  if (estimate !== null) return found({ value: estimate, provenance: "estimated", rule });
  const hasGrades = history.disciplines.some((d) => rule.statuses.includes(d.status) && d.grade.status === "found");
  return missing(
    hasGrades
      ? `o histórico não informa o CRA nem a ${rule.weight === "credits" ? "quantidade de créditos" : "carga horária"} das disciplinas, necessária para estimá-lo`
      : "o histórico não informa o CRA e não há notas finais para estimá-lo",
  );
}

/**
 * Compara o CRA oficial com o recálculo pela regra (do documento ou genérica).
 * Num histórico real usado nos testes, a regra impressa aplicada literalmente ficou ~0,1 ponto acima do
 * CRA oficial — o SIGAA usa critérios que não aparecem no documento. Essa diferença é exibida ao aluno.
 */
export function craConsistency(history: AcademicHistory): Field<CraConsistency> {
  const official = history.officialIndices.cra;
  if (official.status !== "found") return missing("sem CRA oficial para comparar");
  const rule = craRuleOf(history);
  const recalculated = estimateCra(history.disciplines, rule);
  if (recalculated === null) return missing("sem notas para recalcular");
  return found({
    official: official.value,
    recalculated: round(recalculated, 2),
    difference: round(recalculated - official.value, 2),
    rule,
  });
}

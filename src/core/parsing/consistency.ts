import type { AcademicHistory, Discipline } from "../domain";

/** Situações que contam como carga horária cumprida no currículo. */
const COUNTS_AS_COMPLETED: ReadonlySet<Discipline["status"]> = new Set(["approved", "exempted"]);
/** Naturezas que não somam diretamente (o crédito aparece na disciplina equivalente/obrigatória). */
const NOT_SUMMED: ReadonlySet<Discipline["nature"]> = new Set(["equivalent", "extracurricular"]);

/** Soma da CH das disciplinas cumpridas do currículo (horas), conforme as regras acima. */
export function sumCompletedWorkload(disciplines: readonly Discipline[]): number {
  return disciplines
    .filter((d) => COUNTS_AS_COMPLETED.has(d.status) && !NOT_SUMMED.has(d.nature))
    .reduce((sum, d) => sum + (d.workloadHours.status === "found" ? d.workloadHours.value : 0), 0);
}

/**
 * Validação cruzada: o que lemos nas tabelas bate com os totais impressos no histórico?
 * Gera avisos neutros (sem dados pessoais) quando algo não confere — os indicadores
 * sempre priorizam os valores informados pelo próprio histórico.
 */
export function checkConsistency(history: AcademicHistory, hasLegend: boolean): string[] {
  const warnings: string[] = [];
  const { required, completed, pending } = history.workload;

  if (required.status === "found" && completed.status === "found" && pending.status === "found") {
    if (Math.abs(required.value - completed.value - pending.value) >= 0.5) {
      warnings.push("Os totais de carga horária do histórico (exigido, integralizado e pendente) não fecham entre si.");
    }
  }
  // Só compara a soma das disciplinas quando a legenda permite saber o que é equivalente/extracurricular.
  if (hasLegend && completed.status === "found") {
    const sum = sumCompletedWorkload(history.disciplines);
    if (Math.abs(sum - completed.value) >= 0.5) {
      warnings.push(
        `A soma da carga horária das disciplinas cumpridas (${sum} h) difere da carga horária integralizada informada (${completed.value} h). Atividades complementares ou regras da instituição podem explicar a diferença; usaremos o valor informado pelo histórico.`,
      );
    }
  }
  const duplicates = new Map<string, number>();
  for (const d of history.disciplines) {
    if (d.code.status !== "found" || d.term.status !== "found") continue;
    const key = `${d.code.value}@${d.term.value}@${d.rawStatus}`;
    duplicates.set(key, (duplicates.get(key) ?? 0) + 1);
  }
  const repeated = [...duplicates.values()].filter((n) => n > 1).length;
  if (repeated > 0) warnings.push(`${repeated} disciplina(s) aparecem repetidas com o mesmo período e situação.`);
  return warnings;
}

import { compareTerms, parseTermId, type DifficultyItem, type Discipline, type GradedDiscipline } from "../domain";
import { ANALYSIS_PARAMS } from "./constants";
import { FAILED_STATUSES, gradedAttempts } from "./grades";

const termKey = (d: Discipline) => (d.term.status === "found" ? d.term.value : null);
const byTermAsc = (a: Discipline, b: Discipline) => {
  const ta = termKey(a);
  const tb = termKey(b);
  if (!ta || !tb) return ta ? -1 : tb ? 1 : 0;
  return compareTerms(parseTermId(ta)!, parseTermId(tb)!);
};

const toGraded = (d: Discipline, grade: number): GradedDiscipline => ({
  disciplineId: d.id,
  code: d.code.status === "found" ? d.code.value : "—",
  name: d.name.status === "found" ? d.name.value : "Disciplina sem nome",
  term: termKey(d),
  grade,
  status: d.status,
});

/** Maiores e menores notas finais (empate: período mais antigo primeiro). Listas sem sobreposição. */
export function bestAndWorst(disciplines: readonly Discipline[]): {
  best: GradedDiscipline[];
  worst: GradedDiscipline[];
} {
  const graded = gradedAttempts(disciplines);
  const n = ANALYSIS_PARAMS.highlightCount;
  const best = [...graded].sort((a, b) => b.grade - a.grade || byTermAsc(a.discipline, b.discipline)).slice(0, n);
  const bestIds = new Set(best.map((g) => g.discipline.id));
  const worst = [...graded]
    .filter((g) => !bestIds.has(g.discipline.id))
    .sort((a, b) => a.grade - b.grade || byTermAsc(a.discipline, b.discipline))
    .slice(0, n);
  return {
    best: best.map((g) => toGraded(g.discipline, g.grade)),
    worst: worst.map((g) => toGraded(g.discipline, g.grade)),
  };
}

/**
 * Disciplinas com reprovação, agrupadas por código: possíveis pontos de dificuldade.
 * Ordem: mais reprovações primeiro; depois as ainda não superadas.
 */
export function difficulties(disciplines: readonly Discipline[]): DifficultyItem[] {
  const byCode = new Map<string, Discipline[]>();
  for (const d of disciplines) {
    if (d.code.status !== "found") continue;
    byCode.set(d.code.value, [...(byCode.get(d.code.value) ?? []), d]);
  }
  const items: DifficultyItem[] = [];
  for (const [code, attempts] of byCode) {
    const failures = attempts.filter((d) => FAILED_STATUSES.has(d.status));
    if (failures.length === 0) continue;
    const sorted = [...attempts].sort(byTermAsc);
    const last = sorted.at(-1)!;
    items.push({
      code,
      name: last.name.status === "found" ? last.name.value : "Disciplina sem nome",
      attempts: attempts.filter((d) => d.status === "approved" || FAILED_STATUSES.has(d.status)).length,
      failures: failures.length,
      approvedLater: attempts.some((d) => d.status === "approved"),
      inProgress: attempts.some((d) => d.status === "in_progress"),
    });
  }
  return items.sort(
    (a, b) =>
      b.failures - a.failures || Number(a.approvedLater) - Number(b.approvedLater) || a.code.localeCompare(b.code),
  );
}

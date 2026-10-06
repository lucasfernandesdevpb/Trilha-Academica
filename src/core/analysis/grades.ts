import type { Discipline, DisciplineStatus } from "../domain";

/** Situações com resultado final (contam como "cursadas"). */
export const FINAL_STATUSES: ReadonlySet<DisciplineStatus> = new Set([
  "approved",
  "failed_grade",
  "failed_attendance",
  "failed_both",
]);

export const FAILED_STATUSES: ReadonlySet<DisciplineStatus> = new Set([
  "failed_grade",
  "failed_attendance",
  "failed_both",
]);

export interface GradedEntry {
  readonly discipline: Discipline;
  readonly grade: number;
  /** Carga horária (horas), quando informada. */
  readonly hours: number | null;
}

/** Tentativas com resultado final E nota numérica. */
export function gradedAttempts(disciplines: readonly Discipline[]): GradedEntry[] {
  return disciplines.flatMap((d) =>
    FINAL_STATUSES.has(d.status) && d.grade.status === "found"
      ? [
          {
            discipline: d,
            grade: d.grade.value,
            hours: d.workloadHours.status === "found" ? d.workloadHours.value : null,
          },
        ]
      : [],
  );
}

export const mean = (values: readonly number[]): number | null =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

/** Média ponderada; ignora itens sem peso. `null` se não houver peso total. */
export function weightedMean(items: readonly { value: number; weight: number | null }[]): number | null {
  const valid = items.filter((i): i is { value: number; weight: number } => i.weight !== null && i.weight > 0);
  const total = valid.reduce((s, i) => s + i.weight, 0);
  return total === 0 ? null : valid.reduce((s, i) => s + i.value * i.weight, 0) / total;
}

/** Arredondamento para exibição/comparação estável (evita 7.000000001). */
export const round = (value: number, digits = 2): number => Math.round(value * 10 ** digits) / 10 ** digits;

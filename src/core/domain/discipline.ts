import type { Field } from "./field";
import type { TermId } from "./term";

/**
 * Situações normalizadas de uma disciplina.
 *
 * O SIGAA usa siglas/descrições que variam entre instituições (APR, REP, REPF,
 * TRANC, DISP, CUMP, MATR...). O parser (Etapa 3) traduz essas variações para
 * este conjunto fechado, guardando sempre o texto original em `rawStatus`.
 */
export const DISCIPLINE_STATUSES = [
  "approved", // Aprovada
  "failed_grade", // Reprovada por nota/média
  "failed_attendance", // Reprovada por frequência/falta
  "failed_both", // Reprovada por nota e frequência
  "in_progress", // Matriculada / em andamento
  "pending", // Pendente / não cursada (componente obrigatório ainda não integralizado)
  "locked", // Trancada / cancelada
  "exempted", // Dispensada / aproveitada / equivalência / incorporada
  "other", // Qualquer situação não reconhecida (texto original preservado)
] as const;

export type DisciplineStatus = (typeof DISCIPLINE_STATUSES)[number];

/** Rótulos em português para exibição. */
export const DISCIPLINE_STATUS_LABEL: Record<DisciplineStatus, string> = {
  approved: "Aprovada",
  failed_grade: "Reprovada por nota",
  failed_attendance: "Reprovada por frequência",
  failed_both: "Reprovada por nota e frequência",
  in_progress: "Em andamento",
  pending: "Pendente",
  locked: "Trancada",
  exempted: "Dispensada/aproveitada",
  other: "Outra situação",
};

export type DisciplineNature = "mandatory" | "elective" | "complementary" | "unknown";

/** Uma disciplina (componente curricular) como aparece no histórico. */
export interface Discipline {
  /** Identificador estável dentro do histórico (ex.: `${code}-${term}-${index}`). */
  readonly id: string;
  readonly code: Field<string>;
  readonly name: Field<string>;
  readonly term: Field<TermId>;
  /** Carga horária em horas. */
  readonly workloadHours: Field<number>;
  readonly credits: Field<number>;
  /** Nota/média final na escala do histórico (normalmente 0–10). */
  readonly grade: Field<number>;
  /** Frequência em percentual (0–100). */
  readonly attendancePercent: Field<number>;
  readonly status: DisciplineStatus;
  /** Texto original da situação, exatamente como no documento. */
  readonly rawStatus: string;
  readonly nature: DisciplineNature;
}

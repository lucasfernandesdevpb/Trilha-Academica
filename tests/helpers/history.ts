import {
  found,
  missing,
  type AcademicHistory,
  type CraRule,
  type Discipline,
  type DisciplineStatus,
  type Field,
  type TermId,
} from "@/core/domain";

let seq = 0;

/** Disciplina de teste: só o que importa para a análise; o resto com padrões neutros. */
export function disc(
  status: DisciplineStatus,
  opts: {
    grade?: number;
    hours?: number;
    credits?: number;
    term?: string;
    code?: string;
    name?: string;
    nature?: Discipline["nature"];
  } = {},
): Discipline {
  seq += 1;
  const code = opts.code ?? `T${String(seq).padStart(4, "0")}`;
  return {
    id: `t-${seq}`,
    page: 1,
    section: missing(),
    code: found(code),
    name: found(opts.name ?? `DISCIPLINA ${code}`),
    term: opts.term ? found(opts.term as TermId) : missing(),
    workloadHours: opts.hours !== undefined ? found(opts.hours) : missing(),
    credits: opts.credits !== undefined ? found(opts.credits) : missing(),
    grade: opts.grade !== undefined ? found(opts.grade) : missing(),
    attendancePercent: missing(),
    classGroup: missing(),
    status,
    rawStatus: status.toUpperCase(),
    typeCode: missing(),
    nature: opts.nature ?? "mandatory",
  };
}

const f = <T>(v: T | undefined): Field<T> => (v === undefined ? missing() : found(v));

/** Histórico de teste com padrões neutros. */
export function makeHistory(
  disciplines: Discipline[],
  opts: {
    cra?: number;
    craRule?: CraRule;
    required?: number;
    completed?: number;
    pending?: number;
    period?: { current: number; min?: number; max?: number };
  } = {},
): AcademicHistory {
  return {
    format: "sigaa",
    institution: missing(),
    issuedAt: missing(),
    source: { pageCount: 1, recognitionConfidence: 1 },
    student: { name: missing(), registration: missing() },
    course: {
      name: missing(),
      campus: missing(),
      shift: missing(),
      modality: missing(),
      curriculum: missing(),
      entryTerm: missing(),
      entryForm: missing(),
      academicStatus: missing(),
      periodProgress: f(opts.period),
      completionDeadline: missing(),
      lockedTerms: missing(),
    },
    terms: [],
    disciplines,
    officialIndices: { cra: f(opts.cra), craRule: f(opts.craRule), others: {} },
    workload: { required: f(opts.required), completed: f(opts.completed), pending: f(opts.pending) },
    equivalences: [],
    stats: { rows: disciplines.length, skippedRows: 0, tables: 1 },
    warnings: [],
  };
}

import type { Discipline } from "./discipline";
import type { Field } from "./field";
import type { AcademicTerm, TermId } from "./term";

/** Dados pessoais mínimos. Tratados como sensíveis: nunca vão para logs. */
export interface Student {
  readonly name: Field<string>;
  readonly registration: Field<string>; // matrícula
}

export interface Course {
  readonly name: Field<string>;
  readonly campus: Field<string>;
  readonly curriculum: Field<string>; // currículo / estrutura curricular
  readonly shift: Field<string>; // turno
  readonly entryTerm: Field<TermId>; // período de ingresso
  readonly academicStatus: Field<string>; // situação acadêmica (ATIVO, CONCLUÍDO...)
  /** Carga horária exigida para integralização, quando o histórico informa. */
  readonly requiredWorkloadHours: Field<number>;
  readonly requiredCredits: Field<number>;
}

/** Índices oficiais impressos no histórico (nunca calculados aqui). */
export interface OfficialIndices {
  readonly cra: Field<number>;
  /** Outros índices que algumas instituições publicam (MC, IECH, IEPL, IEA...). */
  readonly others: Readonly<Record<string, number>>;
}

/** Formatos de histórico reconhecidos. Extensível para outras instituições/sistemas. */
export type HistoryFormat = "sigaa" | "unknown";

/** Histórico acadêmico já interpretado (saída do parser, entrada da análise). */
export interface AcademicHistory {
  readonly format: HistoryFormat;
  readonly institution: Field<string>;
  readonly student: Student;
  readonly course: Course;
  readonly terms: readonly AcademicTerm[];
  readonly disciplines: readonly Discipline[];
  readonly officialIndices: OfficialIndices;
  /** Avisos do parser (linhas ilegíveis, campos ausentes...). Sem dados pessoais. */
  readonly warnings: readonly string[];
}

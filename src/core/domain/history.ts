import type { Discipline } from "./discipline";
import type { Field } from "./field";
import type { CraRule } from "./rules";
import type { AcademicTerm, TermId } from "./term";

/** Dados pessoais mínimos. Tratados como sensíveis: nunca vão para logs. */
export interface Student {
  readonly name: Field<string>;
  readonly registration: Field<string>; // matrícula
}

export interface PeriodProgress {
  /** Período letivo atual do aluno no curso (ex.: 10). */
  readonly current: number;
  readonly min?: number;
  readonly max?: number;
}

export interface CompletionDeadline {
  readonly expected: TermId;
  readonly max?: TermId;
}

export interface LockedTermsUsage {
  readonly used: number;
  readonly max?: number;
}

export interface Course {
  /** Nome do curso (ex.: "CIÊNCIA DA COMPUTAÇÃO (BACHARELADO)"). */
  readonly name: Field<string>;
  readonly campus: Field<string>;
  readonly shift: Field<string>; // turno
  readonly modality: Field<string>; // presencial / a distância
  readonly curriculum: Field<string>; // currículo / estrutura curricular
  readonly entryTerm: Field<TermId>; // período de ingresso
  readonly entryForm: Field<string>; // forma de ingresso (SiSU...)
  readonly academicStatus: Field<string>; // situação acadêmica (ATIVO, CONCLUÍDO...)
  readonly periodProgress: Field<PeriodProgress>;
  readonly completionDeadline: Field<CompletionDeadline>;
  readonly lockedTerms: Field<LockedTermsUsage>;
}

/** Totalização de carga horária, como informada pelo histórico (horas). */
export interface WorkloadSummary {
  readonly required: Field<number>;
  readonly completed: Field<number>;
  readonly pending: Field<number>;
}

/** "Cumpriu X através de Y". */
export interface Equivalence {
  readonly fulfilledCode: string;
  readonly fulfilledName: string;
  readonly viaCode: string;
  readonly viaName: string;
}

/** Estatísticas da leitura — para transparência e para detectar regressões do parser. */
export interface ParseStats {
  /** Linhas de tabela reconhecidas como disciplina. */
  readonly rows: number;
  /** Linhas com cara de disciplina que não puderam ser lidas. */
  readonly skippedRows: number;
  readonly tables: number;
}

/** Índices oficiais impressos no histórico (nunca calculados aqui). */
export interface OfficialIndices {
  readonly cra: Field<number>;
  /** Regra do CRA descrita no próprio documento (quando houver). */
  readonly craRule: Field<CraRule>;
  /** Outros índices que algumas instituições publicam (MC, IECH, IEPL, IEA...). */
  readonly others: Readonly<Record<string, number>>;
}

/** Sobre o documento de origem (transparência da leitura). */
export interface DocumentSource {
  readonly pageCount: number;
  /** Confiança do reconhecimento do formato, 0–1. */
  readonly recognitionConfidence: number;
}

/** Formatos de histórico reconhecidos. Extensível para outras instituições/sistemas. */
export type HistoryFormat = "sigaa" | "unknown";

/** Histórico acadêmico já interpretado (saída do parser, entrada da análise). */
export interface AcademicHistory {
  readonly format: HistoryFormat;
  readonly institution: Field<string>;
  readonly issuedAt: Field<string>; // dd/mm/aaaa
  readonly source: DocumentSource;
  readonly student: Student;
  readonly course: Course;
  /** Períodos letivos em que houve disciplinas, em ordem cronológica. */
  readonly terms: readonly AcademicTerm[];
  readonly disciplines: readonly Discipline[];
  readonly officialIndices: OfficialIndices;
  readonly workload: WorkloadSummary;
  readonly equivalences: readonly Equivalence[];
  readonly stats: ParseStats;
  /** Avisos do parser (linhas ilegíveis, campos ausentes...). Sem dados pessoais. */
  readonly warnings: readonly string[];
}

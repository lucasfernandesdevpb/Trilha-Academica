/**
 * Período letivo. No SIGAA aparece como "2023.1", "2023.2", "2024.3" (férias) etc.
 * `TermId` é o identificador canônico no formato "AAAA.P".
 */
export type TermId = `${number}.${number}`;

export interface AcademicTerm {
  readonly id: TermId;
  readonly year: number;
  /** 1, 2 para semestres regulares; outros valores para períodos especiais. */
  readonly period: number;
}

const TERM_PATTERN = /^(\d{4})\.(\d{1,2})$/;

/** Converte "2023.1" em `AcademicTerm`. Retorna `null` se o texto não for um período válido. */
export function parseTermId(text: string): AcademicTerm | null {
  const match = TERM_PATTERN.exec(text.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const period = Number(match[2]);
  if (year < 1950 || year > 2100) return null;
  return { id: `${year}.${period}` as TermId, year, period };
}

/** Ordenação cronológica de períodos. */
export function compareTerms(a: AcademicTerm, b: AcademicTerm): number {
  return a.year - b.year || a.period - b.period;
}

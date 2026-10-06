import { compareTerms, parseTermId, type AcademicHistory, type AcademicTerm } from "../domain";
import { AppError } from "../errors/app-error";
import type { ExtractedDocument } from "../extraction";
import type { RecognitionResult } from "../recognition";
import { checkConsistency } from "./consistency";
import { parseNatureLegend } from "./legend";
import { parseDisciplines } from "./parse-disciplines";
import {
  parseCourse,
  parseEquivalences,
  parseOfficialIndices,
  parseStudent,
  parseWorkload,
} from "./parse-general";

/**
 * Converte o texto extraído de um histórico do SIGAA (já reconhecido) em `AcademicHistory`.
 * Nada é inventado: todo dado ausente vira `missing` e aparece como "não encontrado".
 */
export function parseHistory(doc: ExtractedDocument, recognition: RecognitionResult): AcademicHistory {
  const warnings: string[] = [];
  const legend = parseNatureLegend(doc);
  const table = parseDisciplines(doc, legend);
  warnings.push(...table.warnings);

  if (table.disciplines.length === 0) {
    throw new AppError("HISTORY_PARSE_FAILED", { details: { tables: table.tables, skipped: table.skippedRows } });
  }

  const terms = new Map<string, AcademicTerm>();
  for (const d of table.disciplines) {
    if (d.term.status !== "found") continue;
    const term = parseTermId(d.term.value);
    if (term) terms.set(term.id, term);
  }

  const workload = parseWorkload(doc, warnings);
  const history: AcademicHistory = {
    format: recognition.format,
    institution: recognition.institution,
    issuedAt: recognition.issuedAt,
    source: { pageCount: doc.pageCount, recognitionConfidence: recognition.confidence },
    student: parseStudent(doc),
    course: parseCourse(doc),
    terms: [...terms.values()].sort(compareTerms),
    disciplines: table.disciplines,
    officialIndices: parseOfficialIndices(doc),
    workload,
    equivalences: parseEquivalences(doc),
    stats: { rows: table.disciplines.length, skippedRows: table.skippedRows, tables: table.tables },
    warnings,
  };
  return { ...history, warnings: [...warnings, ...checkConsistency(history, legend.size > 0)] };
}

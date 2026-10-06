import { found, missing, type Field, type HistoryFormat } from "../domain";
import { AppError } from "../errors/app-error";
import { documentText, foldText, pageText, type ExtractedDocument } from "../extraction";
import {
  ACADEMIC_SIGNALS,
  MIN_ACADEMIC_SCORE,
  MIN_SIGAA_SCORE,
  REQUIRED_ACADEMIC_SIGNALS,
  SIGAA_CONFIDENCE_CAP,
  SIGAA_SIGNALS,
  type Signal,
  type SignalContext,
} from "./signals";

export interface PageCompleteness {
  /** Total de páginas declarado no rodapé ("Página X de Y"), se houver. */
  readonly declaredTotal: Field<number>;
  /** Números de página declarados que não estão no arquivo. */
  readonly missingPages: readonly number[];
}

export interface RecognitionResult {
  readonly format: HistoryFormat;
  /** 0–1: proporção do peso dos sinais encontrados. */
  readonly confidence: number;
  readonly matchedSignals: readonly string[];
  readonly institution: Field<string>;
  readonly issuedAt: Field<string>; // dd/mm/aaaa
  readonly completeness: PageCompleteness;
}

const PAGE_MARKER = /pagina\s*(\d{1,3})\s*de\s*(\d{1,3})/;
const ISSUED_AT = /emitid[oa](?: em)?\s*(\d{2}\/\d{2}\/\d{4})/;
const INSTITUTION_LINE = /\b(universidade|instituto federal|faculdade|centro universitario|escola)\b/;

const score = (signals: readonly Signal[], folded: string, ctx: SignalContext) => {
  const matched = signals.filter((s) => s.test(folded, ctx));
  return { matched, total: matched.reduce((sum, s) => sum + s.weight, 0) };
};

const maxWeight = (signals: readonly Signal[]) => signals.reduce((sum, s) => sum + s.weight, 0);

/** Confiança = proporção dos sinais encontrados (SIGAA limitado ao teto de evidências alternativas). */
export function computeConfidence(academicScore: number, sigaaScore: number): number {
  const total = academicScore + Math.min(sigaaScore, SIGAA_CONFIDENCE_CAP);
  return Math.round((total / (maxWeight(ACADEMIC_SIGNALS) + SIGAA_CONFIDENCE_CAP)) * 100) / 100;
}

/** Lê "Página X de Y" de cada página para verificar se o arquivo está completo. */
export function checkCompleteness(doc: ExtractedDocument): PageCompleteness {
  let declaredTotal = 0;
  const declaredNumbers = new Set<number>();
  for (const page of doc.pages) {
    const match = PAGE_MARKER.exec(foldText(pageText(page)));
    if (!match) continue;
    declaredNumbers.add(Number(match[1]));
    declaredTotal = Math.max(declaredTotal, Number(match[2]));
  }
  if (declaredTotal === 0) return { declaredTotal: missing("sem numeração de páginas"), missingPages: [] };
  const missingPages: number[] = [];
  for (let n = 1; n <= declaredTotal; n++) if (!declaredNumbers.has(n)) missingPages.push(n);
  // Arquivo com menos páginas do que o declarado, mesmo sem marcador em alguma delas.
  if (doc.pageCount < declaredTotal && missingPages.length === 0) missingPages.push(declaredTotal);
  return { declaredTotal: found(declaredTotal), missingPages };
}

function findInstitution(doc: ExtractedDocument): Field<string> {
  const firstPage = doc.pages[0];
  const line = firstPage?.lines.slice(0, 8).find((l) => INSTITUTION_LINE.test(foldText(l.text)));
  return line ? found(line.text, line.text) : missing("instituição não identificada no cabeçalho");
}

/**
 * Reconhece se o documento é um histórico do SIGAA completo.
 * Lança `AppError` com o motivo específico quando não for.
 */
export function recognizeHistory(doc: ExtractedDocument): RecognitionResult {
  const folded = foldText(documentText(doc));
  const ctx: SignalContext = { creator: foldText(doc.info.creator ?? "") };

  const academic = score(ACADEMIC_SIGNALS, folded, ctx);
  const sigaa = score(SIGAA_SIGNALS, folded, ctx);
  const matchedIds = [...academic.matched, ...sigaa.matched].map((s) => s.id);
  const hasRequired = REQUIRED_ACADEMIC_SIGNALS.every((id) => matchedIds.includes(id));

  if (academic.total < MIN_ACADEMIC_SCORE || !hasRequired) {
    throw new AppError("HISTORY_UNRECOGNIZED", { details: { academicScore: academic.total } });
  }
  if (sigaa.total < MIN_SIGAA_SCORE) {
    throw new AppError("HISTORY_OTHER_SYSTEM", { details: { sigaaScore: sigaa.total } });
  }

  const completeness = checkCompleteness(doc);
  if (completeness.missingPages.length > 0) {
    throw new AppError("HISTORY_INCOMPLETE", {
      details: { missingPages: completeness.missingPages.join(","), pagesInFile: doc.pageCount },
    });
  }

  const issued = ISSUED_AT.exec(folded);
  return {
    format: "sigaa",
    confidence: computeConfidence(academic.total, sigaa.total),
    matchedSignals: matchedIds,
    institution: findInstitution(doc),
    issuedAt: issued?.[1] ? found(issued[1]) : missing("data de emissão não encontrada"),
    completeness,
  };
}

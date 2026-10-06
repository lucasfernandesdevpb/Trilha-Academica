import {
  found,
  missing,
  parseTermId,
  type CompletionDeadline,
  type Course,
  type Equivalence,
  type Field,
  type LockedTermsUsage,
  type OfficialIndices,
  type PeriodProgress,
  type Student,
  type TermId,
  type WorkloadSummary,
} from "../domain";
import { foldText, type ExtractedDocument } from "../extraction";
import { parseCraRule } from "./cra-rule";
import { findLabeledValue } from "./labeled-values";
import { parseLocaleNumber } from "./values";

/**
 * Rótulos aceitos para cada dado (texto dobrado, sem ":"). Para suportar outra
 * instalação do SIGAA, acrescente variações aqui e uma fixture correspondente.
 *
 * Deliberadamente NÃO extraímos CPF, filiação, data/local de nascimento nem
 * nacionalidade: não são necessários para a análise (minimização de dados).
 */
export const LABELS = {
  name: /^(nome|discente|aluno\(a\)|aluno|nome do discente)$/,
  registration: /^(matricula|n[ºo°]? de matricula)$/,
  course: /^(curso)$/,
  campus: /^(campus|unidade|centro)$/,
  shift: /^(turno)$/,
  modality: /^(modalidade)$/,
  curriculum: /^(curriculo|estrutura curricular|matriz curricular)$/,
  entryTerm: /^(ano\/per\.? inicial|ano\/periodo inicial|ano-periodo de ingresso|periodo de ingresso|ingresso)$/,
  entryForm: /^(forma de ingresso)$/,
  academicStatus: /^(status|situacao academica|situacao do discente|vinculo)$/,
  periodProgress: /^(periodo letivo atual|periodo atual)$/,
  completionDeadline: /^(prazo p\/ conclusao|prazo para conclusao|prazo de conclusao)$/,
  lockedTerms: /^(trancamentos)$/,
  cra: /^(cra|c\.r\.a\.|coeficiente de rendimento academico)$/,
  completedWorkload: /^(carga horaria integralizada|ch integralizada)$/,
  requiredWorkload: /^(carga horaria exigida|ch exigida|carga horaria total do curso)$/,
  pendingWorkload: /^(carga horaria pendente|ch pendente)$/,
} as const;

/** Índices além do CRA que algumas instalações publicam. Ficam separados — não são o CRA. */
const OTHER_INDEX_LABELS = /^(ira|mc|iea|iech|iepl|ipa|ira geral|media de conclusao)$/;

const isNumber = (t: string) => parseLocaleNumber(t) !== null;
const firstTerm = (text: string): TermId | null => {
  const match = /\b(\d{4}\.\d{1,2})\b/.exec(text);
  return match?.[1] ? (parseTermId(match[1])?.id ?? null) : null;
};

const SHIFT = /\b(matutino|vespertino|noturno|integral|diurno|manha|tarde|noite)\b/;
const MODALITY = /\b(presencial|a distancia|ead|semipresencial)\b/;

/**
 * Interpreta "NOME - CAMPUS - TURNO - MODALIDADE" (formato do SIGAA). Cada parte só é
 * atribuída se for reconhecível; o que não puder ser determinado fica "missing".
 */
export function splitCourseLine(raw: string): Pick<Course, "name" | "campus" | "shift" | "modality"> {
  const parts = raw
    .split(/\s+[-–]\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const [name, ...rest] = parts;
  const shift = rest.find((p) => SHIFT.test(foldText(p)));
  const modality = rest.find((p) => MODALITY.test(foldText(p)) && p !== shift);
  const others = rest.filter((p) => p !== shift && p !== modality);
  return {
    name: name ? found(name, raw) : missing(),
    shift: shift ? found(shift) : missing("turno não informado"),
    modality: modality ? found(modality) : missing("modalidade não informada"),
    // Campus só quando sobra exatamente uma parte não identificada — senão seria um palpite.
    campus: others.length === 1 && others[0] ? found(others[0]) : missing("campus não identificado"),
  };
}

export function parseStudent(doc: ExtractedDocument): Student {
  return {
    name: findLabeledValue(doc, LABELS.name, { validate: (t) => /\p{L}{2,}/u.test(t) }),
    registration: findLabeledValue(doc, LABELS.registration, { validate: (t) => /^[\w.-]{4,20}$/.test(t) }),
  };
}

const fieldMap = <T>(field: Field<string>, map: (raw: string) => T | null, reason: string): Field<T> => {
  if (field.status !== "found") return missing(field.reason);
  const value = map(field.value);
  return value === null ? missing(reason) : found(value, field.value);
};

export function parseCourse(doc: ExtractedDocument): Course {
  const courseRaw = findLabeledValue(doc, LABELS.course);
  const split =
    courseRaw.status === "found"
      ? splitCourseLine(courseRaw.value)
      : {
          name: courseRaw,
          campus: missing<string>("curso não encontrado"),
          shift: missing<string>("curso não encontrado"),
          modality: missing<string>("curso não encontrado"),
        };
  const explicit = (label: RegExp, fallback: Field<string>) => {
    const value = findLabeledValue(doc, label);
    return value.status === "found" ? value : fallback;
  };

  return {
    name: split.name,
    campus: explicit(LABELS.campus, split.campus),
    shift: explicit(LABELS.shift, split.shift),
    modality: explicit(LABELS.modality, split.modality),
    curriculum: findLabeledValue(doc, LABELS.curriculum),
    entryTerm: fieldMap(findLabeledValue(doc, LABELS.entryTerm), firstTerm, "período de ingresso ilegível"),
    entryForm: findLabeledValue(doc, LABELS.entryForm),
    academicStatus: findLabeledValue(doc, LABELS.academicStatus, { validate: (t) => /\p{L}/u.test(t) }),
    periodProgress: fieldMap(findLabeledValue(doc, LABELS.periodProgress), parsePeriodProgress, "formato inesperado"),
    completionDeadline: fieldMap(
      findLabeledValue(doc, LABELS.completionDeadline),
      parseCompletionDeadline,
      "formato inesperado",
    ),
    lockedTerms: fieldMap(findLabeledValue(doc, LABELS.lockedTerms), parseLockedTerms, "formato inesperado"),
  };
}

/** "10 (Mínimo: 8 , Máximo: 12) de 10" → { current: 10, min: 8, max: 12 } */
export function parsePeriodProgress(raw: string): PeriodProgress | null {
  const folded = foldText(raw);
  const current = /^\s*(\d{1,2})\b/.exec(folded)?.[1];
  if (!current) return null;
  const min = /minimo:?\s*(\d{1,2})/.exec(folded)?.[1];
  const max = /maximo:?\s*(\d{1,2})/.exec(folded)?.[1];
  return {
    current: Number(current),
    ...(min ? { min: Number(min) } : {}),
    ...(max ? { max: Number(max) } : {}),
  };
}

/** "2025.2 / 2027.2" → { expected: "2025.2", max: "2027.2" } */
export function parseCompletionDeadline(raw: string): CompletionDeadline | null {
  const terms = [...raw.matchAll(/\b(\d{4}\.\d{1,2})\b/g)].map((m) => parseTermId(m[1]!)?.id).filter(Boolean);
  if (terms.length === 0) return null;
  return { expected: terms[0]!, ...(terms[1] ? { max: terms[1] } : {}) };
}

/** "0 / 4" → { used: 0, max: 4 } */
export function parseLockedTerms(raw: string): LockedTermsUsage | null {
  const match = /^\s*(\d{1,2})\s*(?:\/\s*(\d{1,2}))?\s*$/.exec(raw);
  if (!match?.[1]) return null;
  return { used: Number(match[1]), ...(match[2] ? { max: Number(match[2]) } : {}) };
}

export function parseOfficialIndices(doc: ExtractedDocument): OfficialIndices {
  const craField = findLabeledValue(doc, LABELS.cra, { validate: isNumber, searchBelow: 4 });
  const cra: Field<number> =
    craField.status === "found" ? found(parseLocaleNumber(craField.value)!, craField.value) : missing(craField.reason);

  const others: Record<string, number> = {};
  for (const page of doc.pages) {
    for (const line of page.lines) {
      line.fragments.forEach((fragment, i) => {
        const label = /^(.+?):\s*$/.exec(fragment.text)?.[1];
        const value = line.fragments[i + 1]?.text;
        if (!label || !value || !OTHER_INDEX_LABELS.test(foldText(label).trim())) return;
        const number = parseLocaleNumber(value);
        if (number !== null) others[label.trim().toUpperCase()] = number;
      });
    }
  }
  return { cra, others, craRule: parseCraRule(doc) };
}

const WORKLOAD_ROWS = {
  required: /^(exigid[oa]|ch exigida|total exigido)$/,
  completed: /^(integralizad[oa]|cumprid[oa]|ch integralizada)$/,
  pending: /^(pendente|a integralizar|ch pendente)$/,
} as const;

/**
 * Totalização de carga horária. Formato SIGAA: linhas "Exigido / Integralizado / Pendente"
 * com uma coluna por categoria e o TOTAL por último. Só aceitamos o último número como
 * total se ele for igual à soma dos anteriores (ou se for o único número da linha).
 */
export function parseWorkload(doc: ExtractedDocument, warnings: string[]): WorkloadSummary {
  const result: Record<keyof typeof WORKLOAD_ROWS, Field<number>> = {
    required: missing("não informado"),
    completed: missing("não informado"),
    pending: missing("não informado"),
  };
  for (const page of doc.pages) {
    for (const line of page.lines) {
      const [first, ...rest] = line.fragments;
      if (!first) continue;
      const key = (Object.keys(WORKLOAD_ROWS) as (keyof typeof WORKLOAD_ROWS)[]).find((k) =>
        WORKLOAD_ROWS[k].test(foldText(first.text).trim()),
      );
      if (!key || result[key].status === "found") continue;
      const numbers = rest.map((f) => parseLocaleNumber(f.text));
      if (numbers.length === 0 || numbers.some((n) => n === null)) continue;
      const values = numbers as number[];
      const total = values.at(-1)!;
      const partsSum = values.slice(0, -1).reduce((a, b) => a + b, 0);
      if (values.length === 1 || Math.abs(partsSum - total) < 0.5) {
        result[key] = found(total, line.text);
      } else {
        warnings.push("A totalização de carga horária tem um formato inesperado e não foi considerada.");
      }
    }
  }
  // Formato alternativo: "Carga Horária Integralizada: 390 h"
  const labeled = {
    required: LABELS.requiredWorkload,
    completed: LABELS.completedWorkload,
    pending: LABELS.pendingWorkload,
  } as const;
  for (const key of Object.keys(labeled) as (keyof typeof labeled)[]) {
    if (result[key].status === "found") continue;
    const field = findLabeledValue(doc, labeled[key], { validate: isNumber });
    if (field.status === "found") result[key] = found(parseLocaleNumber(field.value)!, field.value);
  }
  return result;
}

/** "Cumpriu (8103138) NOME através de OUTRO NOME (8103180)" */
const EQUIVALENCE = /^Cumpriu \(([^)]+)\)\s+(.+?)\s+atrav[eé]s de\s+(.+?)\s+\(([^)]+)\)\s*$/i;

export function parseEquivalences(doc: ExtractedDocument): Equivalence[] {
  return doc.pages.flatMap((page) =>
    page.lines.flatMap((line) => {
      const m = EQUIVALENCE.exec(line.text);
      return m ? [{ fulfilledCode: m[1]!, fulfilledName: m[2]!, viaName: m[3]!, viaCode: m[4]! }] : [];
    }),
  );
}

import { foldText, type TextFragment, type TextLine } from "../extraction";
import { isPlaceholder, parseLocaleNumber } from "./values";

/**
 * Colunas conhecidas de tabelas de disciplinas. A tabela é lida a partir do
 * CABEÇALHO da própria página: a posição de cada coluna vem do cabeçalho, nunca de
 * constantes, o que permite layouts com colunas em outra ordem ou ausentes.
 */
export type ColumnKey =
  | "component" // "Componente Curricular" = código + nome
  | "code"
  | "name"
  | "workload"
  | "credits"
  | "type"
  | "term"
  | "classGroup"
  | "attendance"
  | "grade"
  | "status";

/** Rótulos de cabeçalho aceitos (texto dobrado: minúsculo, sem acento, sem ":"). */
const HEADER_PATTERNS: readonly (readonly [ColumnKey, RegExp])[] = [
  ["component", /^(componentes? curricular(es)?|disciplinas?|componente curricular\/disciplina)$/],
  ["code", /^(codigo|cod\.?)$/],
  ["name", /^(nome|nome do componente|descricao)$/],
  ["workload", /^(ch|c\.h\.?|carga horaria|ch total|carga hor\.?|ch \(h\))$/],
  ["credits", /^(cr|cred\.?|creditos)$/],
  ["type", /^(tipo|natureza|nat\.?)$/],
  ["term", /^(ano\/sem\.?|ano\/periodo( letivo)?|ano\/per\.?|ano-periodo|periodo letivo|semestre)$/],
  ["classGroup", /^(turma|tur\.?)$/],
  ["attendance", /^(freq\.?|freq\.? ?%|freq\.? ?\(%\)|frequencia( %)?|% freq\.?)$/],
  ["grade", /^(nota|media|media final|nota final)$/],
  ["status", /^(situacao|sit\.?|resultado)$/],
];

/** Código de componente: letras opcionais + dígitos (ex.: 1234567, ABCD00123, DIM0320). */
export const COMPONENT_CODE = /^[A-Z]{0,8}\d{2,}[A-Z0-9.]*$/i;

/** Validadores de conteúdo por coluna (placeholders "---" são aceitos onde fazem sentido). */
const VALIDATORS: Record<ColumnKey, (text: string) => boolean> = {
  component: (t) => t.length > 0,
  code: (t) => COMPONENT_CODE.test(t),
  name: (t) => /\p{L}/u.test(t),
  workload: (t) => isPlaceholder(t) || parseLocaleNumber(t) !== null,
  credits: (t) => isPlaceholder(t) || parseLocaleNumber(t) !== null,
  type: (t) => isPlaceholder(t) || /^[A-Z]{1,4}$/i.test(t),
  term: (t) => isPlaceholder(t) || /^\d{4}\.\d{1,2}$/.test(t),
  classGroup: (t) => isPlaceholder(t) || /^[A-Z0-9]{1,6}$/i.test(t),
  attendance: (t) => isPlaceholder(t) || parseLocaleNumber(t) !== null,
  grade: (t) => isPlaceholder(t) || parseLocaleNumber(t) !== null,
  status: (t) => /\p{L}/u.test(t) && !isPlaceholder(t),
};

export interface Column {
  readonly key: ColumnKey;
  readonly x0: number;
  readonly x1: number;
  readonly center: number;
}

export interface ColumnLayout {
  /** Colunas em ordem da esquerda para a direita. */
  readonly columns: readonly Column[];
}

const headerKey = (text: string): ColumnKey | null => {
  const folded = foldText(text).replace(/:$/, "").trim();
  return HEADER_PATTERNS.find(([, pattern]) => pattern.test(folded))?.[0] ?? null;
};

/**
 * Reconhece uma linha de cabeçalho de tabela de disciplinas. Exige ≥ 3 colunas
 * conhecidas, incluindo "situação" e alguma coluna de identificação do componente.
 */
export function detectHeader(line: TextLine): ColumnLayout | null {
  const columns: Column[] = [];
  for (const fragment of line.fragments) {
    const key = headerKey(fragment.text);
    if (!key || columns.some((c) => c.key === key)) continue;
    columns.push({ key, x0: fragment.x, x1: fragment.x + fragment.width, center: fragment.x + fragment.width / 2 });
  }
  const keys = new Set(columns.map((c) => c.key));
  const identifies = keys.has("component") || keys.has("code") || keys.has("name");
  if (columns.length < 3 || !keys.has("status") || !identifies) return null;
  return { columns: columns.sort((a, b) => a.x0 - b.x0) };
}

export type RowCells = Partial<Record<ColumnKey, TextFragment[]>>;

const center = (f: TextFragment) => f.x + f.width / 2;

/**
 * Distribui os fragmentos de uma linha entre as colunas.
 * 1) Geometria: cada fragmento vai para a coluna de centro mais próximo.
 * 2) Conteúdo: se o texto não é válido para aquela coluna (ex.: "PENDENTE" centralizado
 *    sob "Nota" quando a linha não tem nota), vai para a coluna válida mais próxima ainda livre.
 * Colunas de texto (componente/nome) aceitam vários fragmentos; as demais, um só.
 */
export function assignCells(line: TextLine, layout: ColumnLayout): RowCells {
  const cells: RowCells = {};
  const multi = (key: ColumnKey) => key === "component" || key === "name";
  for (const fragment of line.fragments) {
    const byDistance = [...layout.columns].sort(
      (a, b) => Math.abs(a.center - center(fragment)) - Math.abs(b.center - center(fragment)),
    );
    const target = byDistance.find((col) => VALIDATORS[col.key](fragment.text) && (multi(col.key) || !cells[col.key]));
    if (!target) continue; // fragmento que não cabe em nenhuma coluna é ignorado
    (cells[target.key] ??= []).push(fragment);
  }
  return cells;
}

export const cellText = (cells: RowCells, key: ColumnKey): string | undefined => {
  const fragments = cells[key];
  return fragments && fragments.length > 0
    ? fragments
        .map((f) => f.text)
        .join(" ")
        .trim()
    : undefined;
};

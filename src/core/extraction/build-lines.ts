import type { TextFragment, TextLine } from "./types";

/**
 * Parâmetros da reconstrução de linhas, relativos à altura da fonte
 * (assim funcionam para qualquer tamanho de letra, sem "pixels mágicos").
 */
export const LINE_BUILDING = {
  /** Dois fragmentos estão na mesma linha se |Δy| ≤ fator × menor altura. */
  sameLineFactor: 0.45,
  /** Tolerância mínima absoluta (pt) para fontes muito pequenas. */
  minTolerance: 1.5,
  /** Insere espaço entre fragmentos se a distância horizontal ≥ fator × altura. */
  spaceGapFactor: 0.15,
} as const;

/** Normaliza o texto de um fragmento: Unicode NFC e espaços colapsados. */
export const normalizeFragmentText = (text: string): string =>
  text.normalize("NFC").replace(/\s+/g, " ").trim();

interface MutableLine {
  ySum: number;
  minHeight: number;
  fragments: TextFragment[];
}

/**
 * Agrupa fragmentos soltos (em qualquer ordem) em linhas de cima para baixo,
 * ordenando cada linha da esquerda para a direita.
 */
export function buildLines(input: readonly TextFragment[]): TextLine[] {
  const fragments = input
    .map((f) => ({ ...f, text: normalizeFragmentText(f.text) }))
    .filter((f) => f.text.length > 0)
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const lines: MutableLine[] = [];
  for (const fragment of fragments) {
    const height = fragment.height > 0 ? fragment.height : 1;
    const target = lines.find((line) => {
      const tolerance = Math.max(
        LINE_BUILDING.minTolerance,
        LINE_BUILDING.sameLineFactor * Math.min(height, line.minHeight),
      );
      return Math.abs(line.ySum / line.fragments.length - fragment.y) <= tolerance;
    });
    if (target) {
      target.fragments.push(fragment);
      target.ySum += fragment.y;
      target.minHeight = Math.min(target.minHeight, height);
    } else {
      lines.push({ ySum: fragment.y, minHeight: height, fragments: [fragment] });
    }
  }

  return lines
    .map((line) => {
      const sorted = [...line.fragments].sort((a, b) => a.x - b.x);
      return { y: line.ySum / sorted.length, fragments: sorted, text: joinFragments(sorted) };
    })
    .sort((a, b) => b.y - a.y);
}

function joinFragments(fragments: readonly TextFragment[]): string {
  let text = "";
  let previous: TextFragment | undefined;
  for (const fragment of fragments) {
    if (previous) {
      const gap = fragment.x - (previous.x + previous.width);
      const threshold = LINE_BUILDING.spaceGapFactor * Math.max(previous.height, fragment.height, 1);
      if (gap >= threshold && !text.endsWith(" ")) text += " ";
    }
    text += fragment.text;
    previous = fragment;
  }
  return text;
}

/** Conta caracteres visíveis (sem espaços). */
export const countVisibleChars = (lines: readonly TextLine[]): number =>
  lines.reduce((total, line) => total + line.text.replace(/\s/g, "").length, 0);

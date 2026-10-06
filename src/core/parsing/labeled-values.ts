import { found, missing, type Field } from "../domain";
import { foldText, type ExtractedDocument, type TextFragment } from "../extraction";

export interface LabelSearchOptions {
  /** Valida o valor encontrado; valores inválidos são ignorados. */
  readonly validate?: (value: string) => boolean;
  /**
   * Procura o valor também nas linhas logo abaixo do rótulo (ex.: "CRA:" com o número
   * em destaque na linha seguinte). Distância máxima em múltiplos da altura da fonte.
   */
  readonly searchBelow?: number;
}

const isLabel = (text: string) => /:\s*$/.test(text);
const foldLabel = (text: string) =>
  foldText(text)
    .replace(/\s*:\s*$/, "")
    .trim();

/**
 * Busca um valor rotulado ("Rótulo:" seguido do valor). Funciona com:
 * - rótulo e valor em fragmentos separados na mesma linha (caso do SIGAA);
 * - rótulo e valor no mesmo fragmento ("Turno: Matutino");
 * - valor logo abaixo do rótulo (com `searchBelow`).
 * Só considera rótulos terminados em ":" — evita confundir com cabeçalhos de tabela.
 */
export function findLabeledValue(
  doc: ExtractedDocument,
  label: RegExp,
  { validate = () => true, searchBelow = 0 }: LabelSearchOptions = {},
): Field<string> {
  for (const page of doc.pages) {
    for (const [lineIndex, line] of page.lines.entries()) {
      for (const [i, fragment] of line.fragments.entries()) {
        // 1) Mesmo fragmento: "Rótulo: valor"
        const inline = /^([^:]{2,60}):\s*(.+)$/.exec(fragment.text);
        if (inline?.[1] && inline[2] && label.test(foldText(inline[1]).trim()) && validate(inline[2].trim())) {
          return found(inline[2].trim(), fragment.text);
        }
        if (!isLabel(fragment.text) || !label.test(foldLabel(fragment.text))) continue;

        // 2) Próximo fragmento na mesma linha (que não seja outro rótulo)
        const next = line.fragments[i + 1];
        if (next && !isLabel(next.text) && validate(next.text.trim())) return found(next.text.trim(), next.text);

        // 3) Logo abaixo, alinhado à direita do início do rótulo
        if (searchBelow > 0) {
          const below = findBelow(page.lines.slice(lineIndex + 1), fragment, searchBelow, validate);
          if (below) return found(below.text.trim(), below.text);
        }
      }
    }
  }
  return missing("não encontrado no documento");
}

function findBelow(
  lines: ExtractedDocument["pages"][number]["lines"],
  label: TextFragment,
  maxHeights: number,
  validate: (value: string) => boolean,
): TextFragment | undefined {
  const maxDistance = maxHeights * Math.max(label.height, 1);
  for (const line of lines) {
    if (label.y - line.y > maxDistance) break;
    const candidate = line.fragments.find((f) => f.x + f.width >= label.x && validate(f.text.trim()));
    if (candidate) return candidate;
  }
  return undefined;
}

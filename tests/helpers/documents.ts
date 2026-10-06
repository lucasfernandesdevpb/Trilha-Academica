import { buildLines, type ExtractedDocument, type PdfTextExtractor, type TextFragment } from "@/core/extraction";

/** Documento extraído em memória, a partir de linhas de texto (um fragmento por linha). */
export function docFrom(pages: string[][], creator?: string): ExtractedDocument {
  const built = pages.map((lines, i) => ({
    number: i + 1,
    width: 595,
    height: 842,
    lines: buildLines(
      lines.map((t, j): TextFragment => ({ text: t, x: 30, y: 800 - j * 12, width: t.length * 4, height: 8 })),
    ),
  }));
  return { pageCount: pages.length, pages: built, info: { creator }, visibleChars: 1000 };
}

/** Célula de texto com posição x explícita (e largura opcional). */
export type CellSpec = readonly [text: string, x: number, width?: number];

/** Documento a partir de linhas com células posicionadas: pages[página] = [linha de cima, ..., linha de baixo]. */
export function docFromCells(pages: (readonly CellSpec[])[][], creator?: string): ExtractedDocument {
  const built = pages.map((lines, p) => ({
    number: p + 1,
    width: 595,
    height: 842,
    lines: buildLines(
      lines.flatMap((cells, j) =>
        cells.map(([text, x, width]): TextFragment => ({
          text,
          x,
          y: 800 - j * 11,
          width: width ?? text.length * 4.4,
          height: 8,
        })),
      ),
    ),
  }));
  return { pageCount: pages.length, pages: built, info: { creator }, visibleChars: 1000 };
}

/** Cabeçalho de tabela nas posições x observadas em históricos reais do SIGAA. */
export const SIGAA_HEADER: readonly CellSpec[] = [
  ["Componente Curricular", 153, 89],
  ["CH", 367, 11],
  ["Tipo", 387, 17],
  ["Ano/Sem", 411, 34],
  ["Turma", 450, 25],
  ["Nota", 481, 17],
  ["Situação", 518, 33],
];

/** Linha de disciplina no layout do SIGAA. Sem período/turma/nota, a situação fica centralizada (como no PDF real). */
export function sigaaRow(
  code: string,
  name: string,
  ch: string,
  type: string,
  term?: string,
  group?: string,
  grade?: string,
  status = "APROVADO",
): CellSpec[] {
  const cells: CellSpec[] = [
    [code, 45, 31],
    [name, 90],
    [ch, 368, 9],
    [type, 390, 11],
  ];
  if (term !== undefined) cells.push([term, term === "---" ? 424 : 416, term === "---" ? 8 : 24]);
  if (group !== undefined) cells.push([group, group === "---" ? 459 : 458, 9]);
  if (grade !== undefined) cells.push([grade, grade === "---" ? 486 : 484, 11]);
  cells.push(term === undefined ? [status, 466, 43] : [status, 512, 45]);
  return cells;
}

const FOOTER: CellSpec[] = [
  ["Verificar autenticidade em https://sigaa.ufex.edu.br. Código de verificação: 0", 31],
  ["Página 1 de 1", 470],
];

/** Histórico SIGAA mínimo (fictício) que passa no reconhecimento E na leitura das disciplinas. */
export const SIGAA_MINIMAL_DOC = docFromCells([
  [
    [["UFEX - Universidade Federal de Exemplo", 210]],
    [
      ["Histórico Escolar", 255],
      ["Emitido em 01/03/2026 às 10:00h", 448],
    ],
    [
      ["Matrícula:", 34, 35],
      ["1", 136],
    ],
    [
      ["CRA:", 379, 19],
      ["7.0", 464],
    ],
    [["PERÍODO 1", 272]],
    SIGAA_HEADER,
    sigaaRow("X0001", "DISCIPLINA A", "60", "OB", "2020.1", "01", "8.0"),
    sigaaRow("X0002", "DISCIPLINA B", "60", "OB", "2020.2", "01", "3.0", "REPROVADO"),
    sigaaRow("X0003", "DISCIPLINA C", "60", "OB", "2021.1", "01", "7.0"),
    FOOTER,
  ],
]);

/** Reconhecido como SIGAA, mas sem tabela legível (linhas inteiras, sem colunas). */
export const SIGAA_NO_TABLE_DOC = docFrom([
  [
    "UFEX - Universidade Federal de Exemplo",
    "Histórico Escolar Emitido em 01/03/2026 às 10:00h",
    "Matrícula: 1",
    "Componente Curricular CH Tipo Ano/Sem Turma Nota Situação",
    "X1 DISCIPLINA A 60 OB 2020.1 01 8.0 APROVADO",
    "X2 DISCIPLINA B 60 OB 2020.2 01 3.0 REPROVADO",
    "X3 DISCIPLINA C 60 OB 2021.1 01 7.0 APROVADO",
    "CRA: 7.0",
    "Verificar autenticidade em https://sigaa.ufex.edu.br. Código de verificação: 0 Página 1 de 1",
  ],
]);

/** Extrator falso: devolve um documento fixo ou lança um erro. */
export const fakeExtractor = (outcome: ExtractedDocument | Error): PdfTextExtractor => ({
  extract: async () => {
    if (outcome instanceof Error) throw outcome;
    return outcome;
  },
});

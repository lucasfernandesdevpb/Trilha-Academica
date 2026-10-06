import { buildLines, type ExtractedDocument, type PdfTextExtractor, type TextFragment } from "@/core/extraction";

/** Documento extraído em memória, a partir de linhas de texto por página. */
export function docFrom(pages: string[][], creator?: string): ExtractedDocument {
  const built = pages.map((lines, i) => ({
    number: i + 1,
    width: 595,
    height: 842,
    lines: buildLines(lines.map((t, j): TextFragment => ({ text: t, x: 30, y: 800 - j * 12, width: t.length * 4, height: 8 }))),
  }));
  return { pageCount: pages.length, pages: built, info: { creator }, visibleChars: 1000 };
}

/** Histórico SIGAA mínimo (fictício) que passa no reconhecimento. */
export const SIGAA_MINIMAL_DOC = docFrom([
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

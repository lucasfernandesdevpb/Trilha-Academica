import type { ExtractedDocument, ExtractedPage } from "./types";

/** Texto de uma página, uma linha por linha do PDF. */
export const pageText = (page: ExtractedPage): string => page.lines.map((l) => l.text).join("\n");

/** Texto completo do documento (páginas separadas por linha em branco). */
export const documentText = (doc: ExtractedDocument): string => doc.pages.map(pageText).join("\n\n");

/**
 * Forma "comparável" de um texto: minúsculas, sem acentos e espaços colapsados.
 * Usada para reconhecer padrões sem depender de acentuação ("Situação" = "SITUACAO").
 */
export const foldText = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[ \t]+/g, " ");

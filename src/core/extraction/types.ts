/**
 * Representação do texto extraído de um PDF, independente da biblioteca usada.
 *
 * Mantemos as COORDENADAS de cada fragmento: o parser (Etapa 3) usa a posição
 * relativa (mesma linha, coluna à direita, logo abaixo) em vez de posições fixas,
 * porque o layout varia entre instituições.
 *
 * Sistema de coordenadas: o do PDF (origem no canto inferior esquerdo, y para cima).
 */
export interface TextFragment {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface TextLine {
  /** y de referência da linha (média dos fragmentos). */
  readonly y: number;
  /** Fragmentos ordenados da esquerda para a direita. */
  readonly fragments: readonly TextFragment[];
  /** Texto da linha, com espaço entre fragmentos separados. */
  readonly text: string;
}

export interface ExtractedPage {
  readonly number: number; // 1-based
  readonly width: number;
  readonly height: number;
  /** Linhas de cima para baixo. */
  readonly lines: readonly TextLine[];
}

export interface DocumentInfo {
  readonly creator?: string;
  readonly producer?: string;
}

export interface ExtractedDocument {
  readonly pageCount: number;
  readonly pages: readonly ExtractedPage[];
  readonly info: DocumentInfo;
  /** Total de caracteres visíveis (sem espaços) — usado para detectar PDF digitalizado. */
  readonly visibleChars: number;
}

/** Porta (contrato) de extração. Implementações vivem em `services/pdf`. */
export interface PdfTextExtractor {
  extract(data: ArrayBuffer, options: { signal: AbortSignal }): Promise<ExtractedDocument>;
}

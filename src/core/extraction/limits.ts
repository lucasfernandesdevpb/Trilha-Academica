export interface ExtractionLimits {
  /** Um histórico do SIGAA tem poucas páginas; acima disso não é um histórico. */
  readonly maxPages: number;
  /** Menos que isso de texto visível = PDF digitalizado/imagem. */
  readonly minVisibleChars: number;
  /** Tempo máximo de leitura antes de desistir (ms). */
  readonly timeoutMs: number;
}

/** Limites da leitura do PDF (documentados e testados). */
export const EXTRACTION_LIMITS: ExtractionLimits = {
  maxPages: 40,
  minVisibleChars: 40,
  timeoutMs: 30_000,
};

import type { AnalysisResult } from "@/core/domain";
import type { PipelineOutcome, RunPipelineOptions } from "@/core/pipeline";
import type { ValidatedFile } from "@/core/upload";

/** Contexto acumulado ao longo das etapas do processamento. */
export interface ProcessingContext {
  readonly file: File;
  readonly validatedFile?: ValidatedFile;
  // Etapa 2: readonly document?: ExtractedDocument;
  // Etapa 3: readonly history?: AcademicHistory;
  readonly result?: AnalysisResult;
}

/**
 * Contrato de um processador de históricos.
 *
 * - `LocalHistoryProcessor` (atual): tudo roda no navegador; o PDF nunca sai do
 *   dispositivo do aluno.
 * - Futuro `RemoteHistoryProcessor`: enviaria o arquivo a uma API própria
 *   (ex.: OCR, IA externa, histórico salvo com login). Deve ficar isolado aqui
 *   e ser documentado em docs/ARCHITECTURE.md, com consentimento explícito.
 */
export interface HistoryProcessor {
  process(file: File, options?: RunPipelineOptions): Promise<PipelineOutcome<ProcessingContext>>;
}

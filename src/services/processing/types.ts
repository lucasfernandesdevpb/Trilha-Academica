import type { AcademicHistory, AnalysisResult } from "@/core/domain";
import type { ExtractedDocument } from "@/core/extraction";
import type { PipelineOutcome, RunPipelineOptions } from "@/core/pipeline";
import type { RecognitionResult } from "@/core/recognition";
import type { ValidatedFile } from "@/core/upload";

/** Contexto acumulado ao longo das etapas do processamento. */
export interface ProcessingContext {
  readonly file: File;
  readonly validatedFile?: ValidatedFile; // etapa "upload"
  readonly document?: ExtractedDocument; // etapa "extraction"
  readonly recognition?: RecognitionResult; // etapa "validation"
  readonly history?: AcademicHistory; // etapa "parsing"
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
  /** Pré-carrega recursos pesados (ex.: leitor de PDF) antes de o aluno clicar em "Analisar". */
  warmUp?(): void;
}

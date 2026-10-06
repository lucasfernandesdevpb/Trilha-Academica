import { analyzeHistory } from "@/core/analysis";
import { AppError } from "@/core/errors";
import type { PdfTextExtractor } from "@/core/extraction";
import { parseHistory } from "@/core/parsing";
import { runPipeline, withMinDuration, type StageHandlers } from "@/core/pipeline";
import { recognizeHistory } from "@/core/recognition";
import { validateFile } from "@/core/upload";
import type { HistoryProcessor, ProcessingContext } from "./types";

async function readFile(file: File): Promise<ArrayBuffer> {
  try {
    return await file.arrayBuffer();
  } catch (cause) {
    throw new AppError("FILE_READ_FAILED", { cause });
  }
}

/**
 * Monta as etapas registradas nesta versão. Cada etapa é uma função pura do
 * `core`; aqui só há a "costura" entre elas.
 */
export function createLocalStageHandlers(extractor: PdfTextExtractor): StageHandlers<ProcessingContext> {
  return {
    upload: async (ctx) => ({ validatedFile: await validateFile(ctx.file) }),
    extraction: async (ctx, { signal }) => ({
      document: await extractor.extract(await readFile(ctx.file), { signal }),
    }),
    validation: async (ctx) => {
      if (!ctx.document) throw new AppError("UNEXPECTED", { details: { reason: "document ausente" } });
      return { recognition: recognizeHistory(ctx.document) };
    },
    parsing: async (ctx) => {
      if (!ctx.document || !ctx.recognition) {
        throw new AppError("UNEXPECTED", { details: { reason: "documento não reconhecido" } });
      }
      return { history: parseHistory(ctx.document, ctx.recognition) };
    },
    analysis: async (ctx) => {
      if (!ctx.history) throw new AppError("UNEXPECTED", { details: { reason: "histórico não lido" } });
      return { result: analyzeHistory(ctx.history) };
    },
  };
}

export interface LocalProcessorOptions {
  readonly extractor: PdfTextExtractor;
  /** Substitui as etapas (testes). */
  readonly handlers?: StageHandlers<ProcessingContext>;
  /** Tempo mínimo visível de cada etapa na UI (ms). 0 = sem atraso. */
  readonly minStageDurationMs?: number;
  readonly warmUp?: () => void;
}

/** Processador que roda 100% no navegador: o arquivo nunca sai do dispositivo. */
export function createLocalHistoryProcessor({
  extractor,
  handlers = createLocalStageHandlers(extractor),
  minStageDurationMs = 0,
  warmUp,
}: LocalProcessorOptions): HistoryProcessor {
  const effective = withMinDuration(handlers, minStageDurationMs);
  return {
    process: (file, options) => runPipeline<ProcessingContext>({ file }, effective, options),
    warmUp,
  };
}

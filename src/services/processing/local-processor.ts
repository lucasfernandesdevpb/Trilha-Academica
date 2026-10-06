import { runPipeline, withMinDuration, type StageHandlers } from "@/core/pipeline";
import { validateFile } from "@/core/upload";
import type { HistoryProcessor, ProcessingContext } from "./types";

/**
 * Handlers registrados nesta versão. Cada etapa futura (extração, validação do
 * histórico, parser, análise) é adicionada aqui como uma função pura do `core`.
 */
export const localStageHandlers: StageHandlers<ProcessingContext> = {
  upload: async (ctx) => ({ validatedFile: await validateFile(ctx.file) }),
  // extraction: Etapa 2
  // validation: Etapa 2
  // parsing:    Etapa 3
  // analysis:   Etapa 4
};

export interface LocalProcessorOptions {
  readonly handlers?: StageHandlers<ProcessingContext>;
  /** Tempo mínimo visível de cada etapa na UI (ms). 0 = sem atraso. */
  readonly minStageDurationMs?: number;
}

/** Processador que roda 100% no navegador: o arquivo nunca sai do dispositivo. */
export function createLocalHistoryProcessor({
  handlers = localStageHandlers,
  minStageDurationMs = 0,
}: LocalProcessorOptions = {}): HistoryProcessor {
  const effective = withMinDuration(handlers, minStageDurationMs);
  return {
    process: (file, options) => runPipeline<ProcessingContext>({ file }, effective, options),
  };
}

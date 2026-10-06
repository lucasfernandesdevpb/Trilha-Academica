import { AppError, toAppError } from "../errors/app-error";
import { PIPELINE_STAGES, type StageId, type StageStatus } from "./stages";

/**
 * Orquestrador genérico do processamento.
 *
 * Cada etapa é um `StageHandler` que recebe o contexto acumulado e devolve um
 * pedaço novo de contexto. Etapas sem handler registrado são marcadas como
 * "unavailable" — assim a UI é honesta sobre o que já existe, e novas etapas
 * (OCR, IA, outros sistemas acadêmicos) entram sem mudar o orquestrador.
 */
export type StageHandler<Ctx> = (ctx: Ctx, options: { signal: AbortSignal }) => Promise<Partial<Ctx>>;

export type StageHandlers<Ctx> = Partial<Record<StageId, StageHandler<Ctx>>>;

export type PipelineOutcome<Ctx> =
  | { readonly status: "completed"; readonly context: Ctx }
  | { readonly status: "incomplete"; readonly context: Ctx; readonly stoppedAt: StageId }
  | { readonly status: "failed"; readonly context: Ctx; readonly failedAt: StageId; readonly error: AppError };

export interface RunPipelineOptions {
  readonly signal?: AbortSignal;
  readonly onStageChange?: (stage: StageId, status: StageStatus) => void;
}

export async function runPipeline<Ctx extends object>(
  initial: Ctx,
  handlers: StageHandlers<Ctx>,
  { signal = new AbortController().signal, onStageChange }: RunPipelineOptions = {},
): Promise<PipelineOutcome<Ctx>> {
  let context = initial;
  const notify = (stage: StageId, status: StageStatus) => onStageChange?.(stage, status);
  const markRest = (fromIndex: number, status: StageStatus) => {
    for (const s of PIPELINE_STAGES.slice(fromIndex)) notify(s.id, status);
  };

  for (const [index, stage] of PIPELINE_STAGES.entries()) {
    const handler = handlers[stage.id];
    if (!handler) {
      markRest(index, "unavailable");
      return { status: "incomplete", context, stoppedAt: stage.id };
    }
    notify(stage.id, "running");
    try {
      if (signal.aborted) throw new AppError("PROCESSING_ABORTED");
      const patch = await handler(context, { signal });
      if (signal.aborted) throw new AppError("PROCESSING_ABORTED");
      context = { ...context, ...patch };
      notify(stage.id, "done");
    } catch (raw) {
      const error = toAppError(raw);
      notify(stage.id, "error");
      markRest(index + 1, "skipped");
      return { status: "failed", context, failedAt: stage.id, error };
    }
  }
  return { status: "completed", context };
}

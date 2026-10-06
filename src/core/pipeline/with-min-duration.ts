import type { StageHandler, StageHandlers } from "./run-pipeline";

const delay = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (ms <= 0 || signal.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
  });

/**
 * Garante que cada etapa fique visível por pelo menos `ms` milissegundos.
 * Puramente de UX: evita que a lista de progresso "pisque". Não altera o resultado.
 */
export function withMinDuration<Ctx>(handlers: StageHandlers<Ctx>, ms: number): StageHandlers<Ctx> {
  if (ms <= 0) return handlers;
  const wrapped: StageHandlers<Ctx> = {};
  for (const [id, handler] of Object.entries(handlers) as [keyof StageHandlers<Ctx>, StageHandler<Ctx>][]) {
    wrapped[id] = async (ctx, opts) => {
      const [patch] = await Promise.all([handler(ctx, opts), delay(ms, opts.signal)]);
      return patch;
    };
  }
  return wrapped;
}

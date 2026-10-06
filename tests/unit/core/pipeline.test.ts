import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/core/errors";
import {
  initialStageStatuses,
  PIPELINE_STAGES,
  runPipeline,
  withMinDuration,
  type StageHandlers,
  type StageId,
  type StageStatus,
} from "@/core/pipeline";

type Ctx = { trail: string[] };
const step =
  (name: string): StageHandlers<Ctx>[StageId] =>
  async (ctx) => ({ trail: [...ctx.trail, name] });

const allHandlers: StageHandlers<Ctx> = Object.fromEntries(PIPELINE_STAGES.map((s) => [s.id, step(s.id)]));

function recorder() {
  const events: [StageId, StageStatus][] = [];
  return { events, onStageChange: (s: StageId, st: StageStatus) => events.push([s, st]) };
}

describe("runPipeline", () => {
  it("executa todas as etapas em ordem e acumula o contexto", async () => {
    const rec = recorder();
    const out = await runPipeline<Ctx>({ trail: [] }, allHandlers, rec);
    expect(out.status).toBe("completed");
    expect(out.context.trail).toEqual(PIPELINE_STAGES.map((s) => s.id));
    expect(rec.events.filter(([, st]) => st === "done")).toHaveLength(PIPELINE_STAGES.length);
  });

  it("marca etapas sem handler como 'unavailable' e retorna 'incomplete'", async () => {
    const rec = recorder();
    const out = await runPipeline<Ctx>({ trail: [] }, { upload: step("upload") }, rec);
    expect(out).toMatchObject({ status: "incomplete", stoppedAt: "extraction" });
    expect(out.context.trail).toEqual(["upload"]);
    expect(rec.events).toEqual([
      ["upload", "running"],
      ["upload", "done"],
      ...PIPELINE_STAGES.slice(1).map((s) => [s.id, "unavailable"]),
    ]);
  });

  it("interrompe no erro, marca o restante como 'skipped' e preserva o código", async () => {
    const rec = recorder();
    const out = await runPipeline<Ctx>(
      { trail: [] },
      {
        ...allHandlers,
        extraction: async () => {
          throw new AppError("PDF_NO_TEXT");
        },
      },
      rec,
    );
    expect(out.status).toBe("failed");
    if (out.status !== "failed") return;
    expect(out.failedAt).toBe("extraction");
    expect(out.error.code).toBe("PDF_NO_TEXT");
    expect(out.context.trail).toEqual(["upload"]);
    expect(rec.events).toContainEqual(["extraction", "error"]);
    expect(rec.events.filter(([, st]) => st === "skipped").map(([s]) => s)).toEqual(
      PIPELINE_STAGES.slice(2).map((s) => s.id),
    );
  });

  it("converte erros desconhecidos em UNEXPECTED (a UI nunca quebra)", async () => {
    const out = await runPipeline<Ctx>(
      { trail: [] },
      {
        upload: async () => {
          throw new TypeError("boom");
        },
      },
    );
    expect(out.status === "failed" && out.error.code).toBe("UNEXPECTED");
  });

  it("respeita cancelamento (PROCESSING_ABORTED)", async () => {
    const controller = new AbortController();
    const out = await runPipeline<Ctx>(
      { trail: [] },
      {
        upload: async (ctx) => {
          controller.abort();
          return { trail: [...ctx.trail, "upload"] };
        },
        extraction: step("extraction"),
      },
      { signal: controller.signal },
    );
    expect(out.status === "failed" && out.error.code).toBe("PROCESSING_ABORTED");
  });

  it("não executa nada se já começou cancelado", async () => {
    const controller = new AbortController();
    controller.abort();
    const handler = vi.fn(step("upload"));
    const out = await runPipeline<Ctx>({ trail: [] }, { upload: handler }, { signal: controller.signal });
    expect(handler).not.toHaveBeenCalled();
    expect(out.status).toBe("failed");
  });
});

describe("withMinDuration", () => {
  it("atrasa cada etapa até o mínimo sem alterar o resultado", async () => {
    vi.useFakeTimers();
    const wrapped = withMinDuration<Ctx>({ upload: step("upload") }, 300);
    let resolved = false;
    const p = wrapped.upload!({ trail: [] }, { signal: new AbortController().signal }).then((r) => {
      resolved = true;
      return r;
    });
    await vi.advanceTimersByTimeAsync(299);
    expect(resolved).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await expect(p).resolves.toEqual({ trail: ["upload"] });
    vi.useRealTimers();
  });

  it("é identidade com 0 ms", () => {
    expect(withMinDuration(allHandlers, 0)).toBe(allHandlers);
  });

  it("libera imediatamente ao cancelar", async () => {
    const controller = new AbortController();
    const wrapped = withMinDuration<Ctx>({ upload: step("upload") }, 60_000);
    const p = wrapped.upload!({ trail: [] }, { signal: controller.signal });
    controller.abort();
    await expect(p).resolves.toEqual({ trail: ["upload"] });
  });
});

describe("initialStageStatuses", () => {
  it("começa com todas as etapas pendentes", () => {
    expect(Object.values(initialStageStatuses()).every((s) => s === "pending")).toBe(true);
    expect(Object.keys(initialStageStatuses())).toEqual(PIPELINE_STAGES.map((s) => s.id));
  });
});

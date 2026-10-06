// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createLocalHistoryProcessor } from "@/services/processing";
import { buildMinimalPdf, NOT_A_PDF_CONTENT } from "../../fixtures/files";
import { nodeExtractor, readPdf } from "../../helpers/pdf";

const processor = () => createLocalHistoryProcessor({ extractor: nodeExtractor() });
const fixtureFile = (name: string) => new File([readPdf(name)], name, { type: "application/pdf" });

describe("LocalHistoryProcessor (pipeline completo, pdf.js real)", () => {
  it("histórico sintético: todas as 5 etapas até a análise completa", async () => {
    const stages: string[] = [];
    const out = await processor().process(fixtureFile("sigaa-sintetico.pdf"), {
      onStageChange: (s, st) => stages.push(`${s}:${st}`),
    });
    expect(out).toMatchObject({ status: "completed" });
    expect(out.context.result?.indicators.counts.attempts).toBe(9);
    expect(out.context.document?.pageCount).toBe(3);
    expect(out.context.recognition?.format).toBe("sigaa");
    expect(out.context.history?.stats.rows).toBe(14);
    expect(stages).toEqual([
      "upload:running",
      "upload:done",
      "extraction:running",
      "extraction:done",
      "validation:running",
      "validation:done",
      "parsing:running",
      "parsing:done",
      "analysis:running",
      "analysis:done",
    ]);
  });

  it.each([
    [
      "arquivo que não é PDF",
      new File([NOT_A_PDF_CONTENT], "h.pdf", { type: "application/pdf" }),
      "upload",
      "FILE_NOT_PDF",
    ],
    ["PDF sem texto", fixtureFile("sem-texto.pdf"), "extraction", "PDF_NO_TEXT"],
    ["PDF protegido", fixtureFile("protegido.pdf"), "extraction", "PDF_ENCRYPTED"],
    ["PDF corrompido", fixtureFile("corrompido.pdf"), "extraction", "PDF_CORRUPTED"],
    [
      "PDF mínimo sem conteúdo acadêmico",
      new File([buildMinimalPdf("Teste de documento qualquer com texto suficiente para leitura")], "h.pdf", {
        type: "application/pdf",
      }),
      "validation",
      "HISTORY_UNRECOGNIZED",
    ],
    ["outro sistema", fixtureFile("outro-sistema.pdf"), "validation", "HISTORY_OTHER_SYSTEM"],
    ["incompleto", fixtureFile("sigaa-incompleto.pdf"), "validation", "HISTORY_INCOMPLETE"],
    ["SIGAA sem tabela legível", fixtureFile("sigaa-sem-tabela.pdf"), "parsing", "HISTORY_PARSE_FAILED"],
  ])("%s → falha em '%s' com %s", async (_label, file, stage, code) => {
    const out = await processor().process(file);
    expect(out).toMatchObject({ status: "failed", failedAt: stage, error: { code } });
  });

  it("expõe warmUp quando fornecido", () => {
    let warmed = false;
    createLocalHistoryProcessor({ extractor: nodeExtractor(), warmUp: () => (warmed = true) }).warmUp?.();
    expect(warmed).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { createLocalHistoryProcessor } from "@/services/processing";
import { buildMinimalPdf, NOT_A_PDF_CONTENT } from "../../fixtures/files";

describe("LocalHistoryProcessor (Etapa 1)", () => {
  it("valida o PDF e para nas etapas ainda não implementadas", async () => {
    const file = new File([buildMinimalPdf()], "h.pdf", { type: "application/pdf" });
    const out = await createLocalHistoryProcessor().process(file);
    expect(out.status).toBe("incomplete");
    expect(out.context.validatedFile?.format).toBe("pdf");
  });
  it("falha na etapa 'upload' para PDF falso", async () => {
    const file = new File([NOT_A_PDF_CONTENT], "h.pdf", { type: "application/pdf" });
    const out = await createLocalHistoryProcessor().process(file);
    expect(out).toMatchObject({ status: "failed", failedAt: "upload", error: { code: "FILE_NOT_PDF" } });
  });
});

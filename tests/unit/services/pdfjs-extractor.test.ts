// @vitest-environment node
import { describe, expect, it } from "vitest";
import { AppError } from "@/core/errors";
import { pageText } from "@/core/extraction";
import { mapPdfjsError } from "@/services/pdf";
import {
  createPdfjsExtractor,
  technicalDetail,
  type PdfjsModule,
  type PdfjsWorker,
} from "@/services/pdf/pdfjs-extractor";
import { errorCodeOf, extractFixture, nodeExtractor, readPdf } from "../../helpers/pdf";

describe("extração com pdf.js (fixtures sintéticas)", () => {
  it("extrai as 3 páginas do histórico sintético, em ordem de leitura", async () => {
    const doc = await extractFixture("sigaa-sintetico.pdf");
    expect(doc.pageCount).toBe(3);
    expect(doc.pages.map((p) => p.number)).toEqual([1, 2, 3]);
    expect(doc.info.creator).toContain("HistoricoDiscente");
    const p1 = pageText(doc.pages[0]!);
    expect(p1).toContain("Matrícula: 20210000001");
    expect(p1).toContain("Status: ATIVO");
    expect(p1).toMatch(/CRA:\n7\.45/); // valor do CRA em linha própria, logo abaixo
    expect(p1).toContain("Página 1 de 3");
    const p2 = pageText(doc.pages[1]!);
    expect(p2).toContain("Componente Curricular CH Tipo Ano/Sem Turma Nota Situação");
    expect(p2).toContain("EX0202 ÁLGEBRA LINEAR 60 OB 2021.2 03 3.0 REP. FALTA");
    expect(doc.visibleChars).toBeGreaterThan(500);
  });

  it("mantém acentuação correta", async () => {
    const doc = await extractFixture("sigaa-sintetico.pdf");
    expect(pageText(doc.pages[1]!)).toContain("INTRODUÇÃO À PROGRAMAÇÃO");
  });

  it.each([
    ["sem-texto.pdf", "PDF_NO_TEXT"],
    ["protegido.pdf", "PDF_ENCRYPTED"],
    ["corrompido.pdf", "PDF_CORRUPTED"],
    ["muitas-paginas.pdf", "PDF_TOO_MANY_PAGES"],
  ])("%s → %s", async (file, code) => {
    expect(await errorCodeOf(extractFixture(file))).toBe(code);
  });

  it("PDF truncado (download interrompido) → PDF_CORRUPTED, nunca erro bruto", async () => {
    expect(await errorCodeOf(extractFixture("truncado.pdf"))).toBe("PDF_CORRUPTED");
  });

  it("respeita cancelamento antes de começar", async () => {
    const controller = new AbortController();
    controller.abort();
    expect(
      await errorCodeOf(nodeExtractor().extract(readPdf("sigaa-sintetico.pdf"), { signal: controller.signal })),
    ).toBe("PROCESSING_ABORTED");
  });

  it("respeita cancelamento durante a leitura", async () => {
    const controller = new AbortController();
    const promise = nodeExtractor({ maxPages: 100 }).extract(readPdf("muitas-paginas.pdf"), {
      signal: controller.signal,
    });
    queueMicrotask(() => controller.abort());
    expect(await errorCodeOf(promise)).toBe("PROCESSING_ABORTED");
  });

  it("aplica o tempo limite", async () => {
    const code = await errorCodeOf(
      nodeExtractor({ timeoutMs: 1, maxPages: 100 }).extract(readPdf("muitas-paginas.pdf"), {
        signal: new AbortController().signal,
      }),
    );
    expect(code).toBe("PDF_TIMEOUT");
  });
});

describe("mapPdfjsError", () => {
  const named = (name: string) => Object.assign(new Error("x"), { name });
  it.each([
    ["PasswordException", "PDF_ENCRYPTED"],
    ["InvalidPDFException", "PDF_CORRUPTED"],
    ["FormatError", "PDF_CORRUPTED"],
    ["MissingPDFException", "PDF_CORRUPTED"],
    ["AbortException", "PROCESSING_ABORTED"],
    // Falhas do LEITOR (não do arquivo) não podem virar "PDF corrompido" — era o que escondia a
    // falha do worker no Safari.
    ["UnknownErrorException", "PDF_READER_FAILED"],
    ["TypeError", "PDF_READER_FAILED"],
    ["Algo", "PDF_READER_FAILED"],
  ])("%s → %s", (name, code) => expect(mapPdfjsError(named(name)).code).toBe(code));
  it("falha do leitor guarda o diagnóstico técnico (tipo + mensagem curta, dígitos longos mascarados)", () => {
    const e = Object.assign(new Error("Module scripts don't support importScripts() 98765432100"), {
      name: "TypeError",
    });
    expect(mapPdfjsError(e).details).toEqual({
      errorType: "TypeError",
      errorDetail: "Module scripts don't support importScripts() #",
    });
    expect(technicalDetail("x".repeat(500))).toHaveLength(160);
  });
  it("preserva AppError", () => {
    const e = new AppError("PDF_NO_TEXT");
    expect(mapPdfjsError(e)).toBe(e);
  });
  it("lida com valores não-Error", () => {
    expect(mapPdfjsError(null)).toMatchObject({
      code: "PDF_READER_FAILED",
      details: { errorType: "object", errorDetail: "(sem mensagem)" },
    });
  });
});

describe("worker compartilhado após falha do leitor", () => {
  const failingPdfjs = (error: unknown) =>
    ({
      VerbosityLevel: { ERRORS: 0 },
      getDocument: () => ({ promise: Promise.reject(error), destroy: () => Promise.resolve() }),
    }) as unknown as PdfjsModule;

  it("descarta o worker quando o leitor falha, para a nova tentativa usar outro", async () => {
    let discarded = 0;
    const extractor = createPdfjsExtractor({
      loadPdfjs: async () => failingPdfjs(new TypeError("Worker was terminated")),
      getWorker: () => ({}) as PdfjsWorker,
      discardWorker: () => discarded++,
    });
    await expect(extractor.extract(new ArrayBuffer(8), { signal: new AbortController().signal })).rejects.toMatchObject(
      { code: "PDF_READER_FAILED", details: { errorType: "TypeError" } },
    );
    expect(discarded).toBe(1);
  });

  it("mantém o worker quando o problema é do arquivo", async () => {
    let discarded = 0;
    const corrupted = Object.assign(new Error("Invalid PDF"), { name: "InvalidPDFException" });
    const extractor = createPdfjsExtractor({
      loadPdfjs: async () => failingPdfjs(corrupted),
      getWorker: () => ({}) as PdfjsWorker,
      discardWorker: () => discarded++,
    });
    await expect(extractor.extract(new ArrayBuffer(8), { signal: new AbortController().signal })).rejects.toMatchObject(
      { code: "PDF_CORRUPTED" },
    );
    expect(discarded).toBe(0);
  });
});

describe("navegadores sem iteração assíncrona de ReadableStream (Safari)", () => {
  it("extrai o texto mesmo sem ReadableStream[Symbol.asyncIterator]", async () => {
    const proto = ReadableStream.prototype as unknown as Record<symbol, unknown>;
    const original = Object.getOwnPropertyDescriptor(proto, Symbol.asyncIterator);
    delete proto[Symbol.asyncIterator];
    try {
      expect(Symbol.asyncIterator in ReadableStream.prototype).toBe(false);
      const doc = await extractFixture("sigaa-sintetico.pdf");
      expect(doc.pageCount).toBe(3);
      expect(pageText(doc.pages[0]!)).toContain("Status: ATIVO");
    } finally {
      if (original) Object.defineProperty(proto, Symbol.asyncIterator, original);
    }
  });
});

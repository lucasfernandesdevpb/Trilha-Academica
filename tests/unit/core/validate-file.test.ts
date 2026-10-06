import { describe, expect, it } from "vitest";
import { AppError } from "@/core/errors";
import {
  ACCEPT_ATTRIBUTE,
  ACCEPTED_FORMATS,
  hasValidSignature,
  pickSingleFile,
  UPLOAD_LIMITS,
  validateFile,
  validateFileMetadata,
} from "@/core/upload";
import { buildMinimalPdf, NOT_A_PDF_CONTENT } from "../../fixtures/files";

const pdfFile = (content: string | Uint8Array = buildMinimalPdf(), name = "historico.pdf", type = "application/pdf") =>
  new File([content as BlobPart], name, { type });

const codeOf = (fn: () => unknown): string | undefined => {
  try {
    fn();
  } catch (e) {
    return e instanceof AppError ? e.code : "NOT_APP_ERROR";
  }
  return undefined;
};

const asyncCodeOf = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e instanceof AppError ? e.code : "NOT_APP_ERROR";
  }
  return undefined;
};

describe("validateFileMetadata", () => {
  it("aceita PDF com MIME correto", () => {
    expect(validateFileMetadata({ name: "historico.pdf", size: 1000, type: "application/pdf" }).id).toBe("pdf");
  });
  it("aceita extensão em maiúsculas", () => {
    expect(validateFileMetadata({ name: "HISTORICO.PDF", size: 1000, type: "application/pdf" }).id).toBe("pdf");
  });
  it("aceita MIME vazio ou genérico (alguns navegadores/SOs não informam)", () => {
    expect(validateFileMetadata({ name: "h.pdf", size: 1, type: "" }).id).toBe("pdf");
    expect(validateFileMetadata({ name: "h.pdf", size: 1, type: "application/octet-stream" }).id).toBe("pdf");
  });
  it.each([
    ["foto.png", "image/png"],
    ["historico.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    ["semextensao", ""],
    ["historico.pdf.exe", "application/x-msdownload"],
  ])("rejeita %s como FILE_WRONG_TYPE", (name, type) => {
    expect(codeOf(() => validateFileMetadata({ name, size: 10, type }))).toBe("FILE_WRONG_TYPE");
  });
  it("rejeita .pdf com MIME incompatível", () => {
    expect(codeOf(() => validateFileMetadata({ name: "x.pdf", size: 10, type: "text/html" }))).toBe("FILE_WRONG_TYPE");
  });
  it("rejeita arquivo vazio", () => {
    expect(codeOf(() => validateFileMetadata({ name: "x.pdf", size: 0, type: "application/pdf" }))).toBe("FILE_EMPTY");
  });
  it("aceita exatamente o limite e rejeita 1 byte acima", () => {
    const max = UPLOAD_LIMITS.maxBytes;
    expect(validateFileMetadata({ name: "x.pdf", size: max, type: "application/pdf" }).id).toBe("pdf");
    expect(codeOf(() => validateFileMetadata({ name: "x.pdf", size: max + 1, type: "application/pdf" }))).toBe(
      "FILE_TOO_LARGE",
    );
  });
});

describe("hasValidSignature", () => {
  const pdf = ACCEPTED_FORMATS[0]!;
  const enc = (s: string) => new TextEncoder().encode(s);
  it("reconhece %PDF- no início", () => expect(hasValidSignature(enc("%PDF-1.7\n..."), pdf)).toBe(true));
  it("tolera bytes antes do cabeçalho (permitido pela especificação)", () =>
    expect(hasValidSignature(enc("﻿\r\n%PDF-1.4"), pdf)).toBe(true));
  it("rejeita conteúdo sem assinatura", () => expect(hasValidSignature(enc(NOT_A_PDF_CONTENT), pdf)).toBe(false));
  it("rejeita buffer vazio", () => expect(hasValidSignature(new Uint8Array(), pdf)).toBe(false));
});

describe("validateFile (metadados + conteúdo)", () => {
  it("valida um PDF real", async () => {
    await expect(validateFile(pdfFile())).resolves.toEqual({
      format: "pdf",
      name: "historico.pdf",
      size: buildMinimalPdf().length,
    });
  });
  it("rejeita .pdf cujo conteúdo não é PDF (FILE_NOT_PDF)", async () => {
    expect(await asyncCodeOf(validateFile(pdfFile(NOT_A_PDF_CONTENT)))).toBe("FILE_NOT_PDF");
  });
  it("rejeita arquivo vazio antes de ler o conteúdo", async () => {
    expect(await asyncCodeOf(validateFile(pdfFile("")))).toBe("FILE_EMPTY");
  });
  it("converte falha de leitura em FILE_READ_FAILED", async () => {
    const broken = pdfFile();
    Object.defineProperty(broken, "slice", { value: () => ({ arrayBuffer: () => Promise.reject(new Error("io")) }) });
    expect(await asyncCodeOf(validateFile(broken))).toBe("FILE_READ_FAILED");
  });
});

describe("pickSingleFile", () => {
  it("retorna o único arquivo", () => expect(pickSingleFile(["a"])).toBe("a"));
  it("FILE_MISSING para null/vazio", () => {
    expect(codeOf(() => pickSingleFile(null))).toBe("FILE_MISSING");
    expect(codeOf(() => pickSingleFile([]))).toBe("FILE_MISSING");
  });
  it("FILE_MULTIPLE para mais de um", () => expect(codeOf(() => pickSingleFile(["a", "b"]))).toBe("FILE_MULTIPLE"));
});

describe("ACCEPT_ATTRIBUTE", () => {
  it("inclui .pdf e application/pdf", () => {
    expect(ACCEPT_ATTRIBUTE).toContain(".pdf");
    expect(ACCEPT_ATTRIBUTE).toContain("application/pdf");
  });
});

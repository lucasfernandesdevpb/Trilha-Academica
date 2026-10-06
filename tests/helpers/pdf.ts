import fs from "node:fs";
import path from "node:path";
import { createPdfjsExtractor } from "@/services/pdf";

export const FIXTURES_DIR = path.resolve("tests/fixtures/pdf");
export const PRIVATE_REAL_HISTORY = path.resolve("tests/fixtures/private/historico-real.pdf");

/** Extrator com pdf.js para Node (sem Web Worker). Use em testes com `@vitest-environment node`. */
export const nodeExtractor = (limits?: Parameters<typeof createPdfjsExtractor>[0]["limits"]) =>
  createPdfjsExtractor({ loadPdfjs: () => import("pdfjs-dist/legacy/build/pdf.mjs"), limits });

export const readPdf = (file: string): ArrayBuffer => {
  const buffer = fs.readFileSync(path.isAbsolute(file) ? file : path.join(FIXTURES_DIR, file));
  return new Uint8Array(buffer).buffer;
};

export const extractFixture = (file: string, limits?: Parameters<typeof nodeExtractor>[0]) =>
  nodeExtractor(limits).extract(readPdf(file), { signal: new AbortController().signal });

export async function errorCodeOf(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
    return undefined;
  } catch (error) {
    return (error as { code?: string }).code ?? "NO_CODE";
  }
}

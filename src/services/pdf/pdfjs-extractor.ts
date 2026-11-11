import { AppError } from "@/core/errors";
import {
  buildLines,
  countVisibleChars,
  EXTRACTION_LIMITS,
  type ExtractedDocument,
  type ExtractionLimits,
  type ExtractedPage,
  type PdfTextExtractor,
  type TextFragment,
} from "@/core/extraction";

export type PdfjsModule = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
export type PdfjsWorker = InstanceType<PdfjsModule["PDFWorker"]>;

export interface PdfjsExtractorOptions {
  /** Carrega o pdf.js sob demanda (mantém a página inicial leve). */
  readonly loadPdfjs: () => Promise<PdfjsModule>;
  /**
   * Fornece o Web Worker do pdf.js (no navegador), gerenciado por quem chama —
   * permite reaproveitá-lo e criá-lo antecipadamente. Ausente = "fake worker" (Node/testes).
   */
  readonly getWorker?: (pdfjs: PdfjsModule) => PdfjsWorker;
  /** Descarta o worker compartilhado depois de uma falha do leitor, para a próxima tentativa usar um novo. */
  readonly discardWorker?: () => void;
  readonly limits?: Partial<ExtractionLimits>;
}

/** Traduz exceções do pdf.js (identificadas pelo `name`) para códigos do domínio. */
export function mapPdfjsError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const name = (error as { name?: string } | null)?.name ?? "";
  if (name === "PasswordException") return new AppError("PDF_ENCRYPTED", { cause: error });
  // Só estes indicam ARQUIVO com problema. Os demais (inclusive UnknownErrorException, que o pdf.js usa
  // para qualquer exceção inesperada no worker) são falhas do LEITOR — não dizem nada sobre o arquivo.
  if (["InvalidPDFException", "FormatError", "MissingPDFException"].includes(name)) {
    return new AppError("PDF_CORRUPTED", { cause: error, details: { errorType: name } });
  }
  if (name === "AbortException") return new AppError("PROCESSING_ABORTED", { cause: error });
  return new AppError("PDF_READER_FAILED", {
    cause: error,
    details: { errorType: name || typeof error, errorDetail: technicalDetail(error) },
  });
}

/**
 * Mensagem técnica do erro, para diagnóstico nos registros. Mensagens do pdf.js/navegador não contêm
 * conteúdo do documento; por precaução, cortamos o tamanho e mascaramos sequências longas de dígitos.
 */
export function technicalDetail(error: unknown): string {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return message.replace(/\d{4,}/g, "#").slice(0, 160) || "(sem mensagem)";
}

type PdfjsPage = Awaited<ReturnType<Awaited<ReturnType<PdfjsModule["getDocument"]>["promise"]>["getPage"]>>;
type TextItems = Awaited<ReturnType<PdfjsPage["getTextContent"]>>["items"];

/**
 * Lê os itens de texto de uma página com `getReader()`.
 *
 * Não usamos `page.getTextContent()`: no pdf.js 6 ele percorre o fluxo com `for await`, o que exige
 * `ReadableStream[Symbol.asyncIterator]` — recurso que o Safari não tem (o build *legacy* não o
 * reproduz). Lá a leitura falhava com TypeError; com o leitor manual funciona em todos os navegadores.
 */
export async function readTextItems(page: Pick<PdfjsPage, "streamTextContent">): Promise<TextItems> {
  const reader = (page.streamTextContent() as ReadableStream<{ items: TextItems }>).getReader();
  const items: TextItems[number][] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      items.push(...value.items);
    }
  } finally {
    reader.releaseLock();
  }
  return items;
}

/**
 * Extrator baseado no pdf.js (Mozilla). Lê página por página, convertendo os
 * itens de texto em fragmentos com coordenadas e reconstruindo as linhas.
 */
export function createPdfjsExtractor({
  loadPdfjs,
  getWorker,
  discardWorker,
  limits,
}: PdfjsExtractorOptions): PdfTextExtractor {
  const { maxPages, minVisibleChars, timeoutMs } = { ...EXTRACTION_LIMITS, ...limits };

  return {
    async extract(data, { signal }) {
      if (signal.aborted) throw new AppError("PROCESSING_ABORTED");
      let pdfjs: PdfjsModule;
      let worker: PdfjsWorker | undefined;
      try {
        pdfjs = await loadPdfjs();
        worker = getWorker?.(pdfjs);
      } catch (error) {
        discardWorker?.();
        throw mapPdfjsError(error);
      }
      const task = pdfjs.getDocument({
        data: new Uint8Array(data),
        worker,
        disableFontFace: true, // só precisamos do texto
        useWasm: false, // nada de WebAssembly/downloads extras: imagens não são decodificadas
        stopAtErrors: false,
        verbosity: pdfjs.VerbosityLevel.ERRORS,
      });

      // Cancelamento e timeout encerram a leitura imediatamente (destrói a tarefa do pdf.js).
      let timer: ReturnType<typeof setTimeout> | undefined;
      let onAbort = () => {};
      const interrupted = new Promise<never>((_, reject) => {
        const fail = (code: "PROCESSING_ABORTED" | "PDF_TIMEOUT") => {
          void task.destroy().catch(() => {});
          reject(new AppError(code));
        };
        onAbort = () => fail("PROCESSING_ABORTED");
        signal.addEventListener("abort", onAbort, { once: true });
        timer = setTimeout(() => fail("PDF_TIMEOUT"), timeoutMs);
      });
      const reading = readDocument();
      reading.catch(() => {}); // evita rejeição não tratada se a leitura perder a corrida

      try {
        return await Promise.race([interrupted, reading]);
      } catch (error) {
        const mapped = mapPdfjsError(error);
        // Um worker que falhou (encerrado pelo navegador, travado...) não deve ser reaproveitado.
        if (mapped.code === "PDF_READER_FAILED" || mapped.code === "PDF_TIMEOUT") discardWorker?.();
        throw mapped;
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", onAbort);
        await task.destroy().catch(() => {}); // libera o documento; o worker compartilhado continua vivo
      }

      async function readDocument(): Promise<ExtractedDocument> {
        const doc = await task.promise;
        if (doc.numPages > maxPages) {
          throw new AppError("PDF_TOO_MANY_PAGES", { details: { pages: doc.numPages } });
        }
        const pages: ExtractedPage[] = [];
        for (let number = 1; number <= doc.numPages; number++) {
          if (signal.aborted) throw new AppError("PROCESSING_ABORTED");
          const page = await doc.getPage(number);
          const [, , width = 0, height = 0] = page.view;
          const items = await readTextItems(page);
          const fragments: TextFragment[] = items.flatMap((item) =>
            "str" in item
              ? [
                  {
                    text: item.str,
                    x: item.transform[4] ?? 0,
                    y: item.transform[5] ?? 0,
                    width: item.width,
                    height: item.height || Math.abs(item.transform[3] ?? 0),
                  },
                ]
              : [],
          );
          pages.push({ number, width, height, lines: buildLines(fragments) });
          page.cleanup();
        }
        const visibleChars = pages.reduce((sum, p) => sum + countVisibleChars(p.lines), 0);
        if (visibleChars < minVisibleChars) throw new AppError("PDF_NO_TEXT", { details: { visibleChars } });

        const { info } = await doc.getMetadata().catch(() => ({ info: {} }));
        const meta = info as { Creator?: unknown; Producer?: unknown };
        return {
          pageCount: doc.numPages,
          pages,
          visibleChars,
          info: {
            creator: typeof meta.Creator === "string" ? meta.Creator : undefined,
            producer: typeof meta.Producer === "string" ? meta.Producer : undefined,
          },
        };
      }
    },
  };
}

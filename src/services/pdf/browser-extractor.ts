import { createPdfjsExtractor, type PdfjsModule, type PdfjsWorker } from "./pdfjs-extractor";

/**
 * Extrator para o navegador.
 * - pdf.js é carregado sob demanda (import dinâmico) só quando há um arquivo.
 * - Build "legacy": compatível com navegadores/celulares mais antigos.
 * - O parsing roda num Web Worker único, criado no pré-carregamento e reaproveitado.
 */
const loadPdfjs = () => import("pdfjs-dist/legacy/build/pdf.mjs");

let sharedWorker: PdfjsWorker | null = null;

/**
 * O worker é um arquivo ESTÁTICO autocontido (copiado por scripts/copy-pdf-worker.mjs), não empacotado:
 * o bootstrap do Turbopack usa importScripts/eval, que o Safari bloqueia sob a CSP do app.
 * A versão na URL evita usar um worker antigo do cache depois de atualizar o pdf.js.
 */
export const pdfWorkerUrl = (version: string) => `/pdfjs/pdf.worker.min.mjs?v=${encodeURIComponent(version)}`;

function getWorker(pdfjs: PdfjsModule): PdfjsWorker {
  if (!sharedWorker || sharedWorker.destroyed) {
    const port = new Worker(pdfWorkerUrl(pdfjs.version), { type: "module" });
    // A tipagem oficial declara `port` como null|undefined (bug do JSDoc do pdf.js); a API aceita um Worker.
    type WorkerParams = ConstructorParameters<PdfjsModule["PDFWorker"]>[0];
    sharedWorker = new pdfjs.PDFWorker({ port } as unknown as WorkerParams);
  }
  return sharedWorker;
}

function discardWorker(): void {
  const worker = sharedWorker;
  sharedWorker = null;
  try {
    worker?.destroy();
  } catch {
    /* já estava encerrado */
  }
}

export const browserPdfExtractor = createPdfjsExtractor({ loadPdfjs, getWorker, discardWorker });

/** Pré-carrega o pdf.js e inicia o worker (ex.: quando o aluno seleciona o arquivo), sem bloquear nada. */
export function preloadPdfEngine(): void {
  void loadPdfjs()
    .then(getWorker)
    .catch(() => {
      /* falhas reais aparecem com mensagem clara na etapa de extração */
    });
}

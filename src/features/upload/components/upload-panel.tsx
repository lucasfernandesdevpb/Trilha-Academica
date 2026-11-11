"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getUserMessage, type ErrorCode } from "@/core/errors";
import { PIPELINE_STAGES } from "@/core/pipeline";
import type { AcademicHistory, AnalysisResult } from "@/core/domain";
import { useAnalysisSession } from "@/features/session/analysis-session";
import { browserPdfExtractor, preloadPdfEngine } from "@/services/pdf/browser-extractor";
import { createLocalHistoryProcessor, type HistoryProcessor } from "@/services/processing";
import { useHistoryProcessing } from "../hooks/use-history-processing";
import { HowToDownload } from "./how-to-download";
import { ProcessingSteps } from "./processing-steps";
import { SelectedFile } from "./selected-file";
import { UploadDropzone } from "./upload-dropzone";

/** Erros transitórios: faz sentido tentar de novo com o mesmo arquivo. */
const RETRYABLE: ReadonlySet<ErrorCode> = new Set([
  "FILE_READ_FAILED",
  "PDF_TIMEOUT",
  "PDF_READER_FAILED",
  "UNEXPECTED",
]);

const MIN_STAGE_MS = 450;

/**
 * Código técnico da falha do leitor, para o estudante repassar ao relatar o problema.
 * Só contém o tipo e a mensagem do erro do pdf.js/navegador (dígitos longos já mascarados), nunca o documento.
 */
function TechnicalDetail({ error }: { error: { details?: Readonly<Record<string, string | number | boolean>> } }) {
  const type = error.details?.errorType;
  const detail = error.details?.errorDetail;
  if (!type && !detail) return null;
  return (
    <span className="mt-2 block text-xs text-text-muted" data-testid="technical-detail">
      Detalhe técnico: {[type, detail].filter(Boolean).join(" — ")}
    </span>
  );
}

export function UploadPanel({ processor: injected }: { processor?: HistoryProcessor }) {
  const router = useRouter();
  const { setResult, setHistory } = useAnalysisSession();
  const processor = useMemo(
    () =>
      injected ??
      createLocalHistoryProcessor({
        extractor: browserPdfExtractor,
        minStageDurationMs: MIN_STAGE_MS,
        warmUp: preloadPdfEngine,
      }),
    [injected],
  );
  const onCompleted = useCallback(
    (result: AnalysisResult) => {
      setResult(result);
      router.push("/analise");
    },
    [router, setResult],
  );
  const onHistoryParsed = useCallback(
    (history: AcademicHistory) => {
      setHistory(history);
      router.push("/analise");
    },
    [router, setHistory],
  );
  const { state, selectFiles, start, cancel, reset } = useHistoryProcessing({
    processor,
    onCompleted,
    onHistoryParsed,
  });

  const errorId = useId();
  const analyzeRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Gerência de foco para usuários de teclado/leitor de tela.
  useEffect(() => {
    if (state.phase === "ready") analyzeRef.current?.focus();
    if (state.phase === "done" || state.phase === "failed") resultRef.current?.focus();
  }, [state.phase]);

  const runningStage =
    state.phase === "processing" ? PIPELINE_STAGES.find((s) => state.stages[s.id] === "running") : undefined;

  return (
    <Card role="region" className="p-4 sm:p-6" aria-labelledby="upload-title">
      <div className="mb-5">
        <h2 id="upload-title" className="text-2xl text-text">
          Seu histórico do SIGAA
        </h2>
        <p className="mt-1 text-text-muted">O PDF original, do jeito que o SIGAA emite.</p>
      </div>

      {/* Região anunciada por leitores de tela durante o processamento. */}
      <p aria-live="polite" className="sr-only">
        {runningStage ? `${runningStage.label}…` : ""}
      </p>

      {state.phase === "idle" ? (
        <div className="flex flex-col gap-4">
          <UploadDropzone onFiles={selectFiles} errorId={state.selectionError ? errorId : undefined} />
          <HowToDownload />
          {state.selectionError ? (
            <div id={errorId}>
              <Alert tone="danger" title={getUserMessage(state.selectionError.code).title}>
                {getUserMessage(state.selectionError.code).description}
              </Alert>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <SelectedFile file={state.file} onRemove={state.phase === "processing" ? undefined : reset} />

          {state.phase === "ready" ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button ref={analyzeRef} size="lg" onClick={start} className="sm:flex-1">
                Analisar histórico
                <ArrowRight aria-hidden className="size-4" />
              </Button>
              <Button size="lg" variant="secondary" onClick={reset}>
                Trocar arquivo
              </Button>
            </div>
          ) : (
            <ProcessingSteps stages={state.stages} />
          )}

          {state.phase === "processing" ? (
            <Button variant="ghost" onClick={cancel} className="self-center">
              Cancelar
            </Button>
          ) : null}

          {state.phase === "done" ? (
            <div ref={resultRef} tabIndex={-1} className="rounded-md outline-none">
              <Alert
                tone="success"
                title={
                  state.context.result
                    ? "Análise concluída"
                    : state.context.history
                      ? "Histórico lido com sucesso"
                      : "Arquivo processado"
                }
                actions={
                  <>
                    {state.context.history ? (
                      <ButtonLink href="/analise" size="sm">
                        {state.context.result ? "Ver análise" : "Ver dados lidos"}
                        <ArrowRight aria-hidden className="size-4" />
                      </ButtonLink>
                    ) : null}
                    <Button variant="secondary" size="sm" onClick={reset}>
                      <RotateCcw aria-hidden className="size-4" />
                      Enviar outro arquivo
                    </Button>
                  </>
                }
              >
                {state.context.history
                  ? `${state.context.history.stats.rows} componentes curriculares lidos. Abrindo a sua análise…`
                  : "O arquivo foi processado, mas não gerou dados para exibir. Tente enviar o histórico novamente."}
              </Alert>
            </div>
          ) : null}

          {state.phase === "failed" ? (
            <div ref={resultRef} tabIndex={-1} className="rounded-md outline-none">
              <Alert
                tone="danger"
                title={getUserMessage(state.error.code).title}
                actions={
                  <>
                    {RETRYABLE.has(state.error.code) ? (
                      <Button size="sm" onClick={start}>
                        <RotateCcw aria-hidden className="size-4" />
                        Tentar novamente
                      </Button>
                    ) : null}
                    <Button variant="secondary" size="sm" onClick={reset}>
                      Escolher outro arquivo
                    </Button>
                  </>
                }
              >
                {getUserMessage(state.error.code).description}
                {state.error.code === "PDF_READER_FAILED" ? <TechnicalDetail error={state.error} /> : null}
              </Alert>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}

"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getUserMessage, type ErrorCode } from "@/core/errors";
import { PIPELINE_STAGES } from "@/core/pipeline";
import type { AnalysisResult } from "@/core/domain";
import { useAnalysisSession } from "@/features/session/analysis-session";
import { createLocalHistoryProcessor, type HistoryProcessor } from "@/services/processing";
import { useHistoryProcessing } from "../hooks/use-history-processing";
import { ProcessingSteps } from "./processing-steps";
import { SelectedFile } from "./selected-file";
import { UploadDropzone } from "./upload-dropzone";

/** Erros transitórios: faz sentido tentar de novo com o mesmo arquivo. */
const RETRYABLE: ReadonlySet<ErrorCode> = new Set(["FILE_READ_FAILED", "UNEXPECTED"]);

const MIN_STAGE_MS = 450;

export function UploadPanel({ processor: injected }: { processor?: HistoryProcessor }) {
  const router = useRouter();
  const { setResult } = useAnalysisSession();
  const processor = useMemo(
    () => injected ?? createLocalHistoryProcessor({ minStageDurationMs: MIN_STAGE_MS }),
    [injected],
  );
  const onCompleted = useCallback(
    (result: AnalysisResult) => {
      setResult(result);
      router.push("/analise");
    },
    [router, setResult],
  );
  const { state, selectFiles, start, cancel, reset } = useHistoryProcessing({ processor, onCompleted });

  const errorId = useId();
  const analyzeRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Gerência de foco para usuários de teclado/leitor de tela.
  useEffect(() => {
    if (state.phase === "ready") analyzeRef.current?.focus();
    if (state.phase === "incomplete" || state.phase === "failed") resultRef.current?.focus();
  }, [state.phase]);

  const runningStage =
    state.phase === "processing" ? PIPELINE_STAGES.find((s) => state.stages[s.id] === "running") : undefined;

  return (
    <Card role="region" className="p-4 sm:p-6" aria-labelledby="upload-title">
      <div className="mb-5">
        <h2 id="upload-title" className="text-lg font-semibold text-text">
          Seu histórico do SIGAA
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          No SIGAA, acesse <strong className="font-medium text-text">Ensino → Emitir Histórico</strong> e envie o PDF gerado.
        </p>
      </div>

      {/* Região anunciada por leitores de tela durante o processamento. */}
      <p aria-live="polite" className="sr-only">
        {runningStage ? `${runningStage.label}…` : ""}
      </p>

      {state.phase === "idle" ? (
        <div className="flex flex-col gap-4">
          <UploadDropzone onFiles={selectFiles} errorId={state.selectionError ? errorId : undefined} />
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

          {state.phase === "incomplete" ? (
            <div ref={resultRef} tabIndex={-1} className="rounded-xl outline-none">
              <Alert
                tone="success"
                title="Arquivo recebido e validado"
                actions={
                  <Button variant="secondary" size="sm" onClick={reset}>
                    <RotateCcw aria-hidden className="size-4" />
                    Enviar outro arquivo
                  </Button>
                }
              >
                Seu PDF passou nas verificações iniciais. A leitura do conteúdo e a análise do desempenho estão em
                desenvolvimento e serão liberadas nas próximas versões.
              </Alert>
            </div>
          ) : null}

          {state.phase === "failed" ? (
            <div ref={resultRef} tabIndex={-1} className="rounded-xl outline-none">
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
              </Alert>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}

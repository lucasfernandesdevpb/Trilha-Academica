"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { AppError, toAppError } from "@/core/errors";
import { logEvent } from "@/core/logging/logger";
import { initialStageStatuses, type StageId, type StageStatus, type StageStatusMap } from "@/core/pipeline";
import { pickSingleFile, validateFileMetadata } from "@/core/upload";
import type { AcademicHistory, AnalysisResult } from "@/core/domain";
import type { HistoryProcessor, ProcessingContext } from "@/services/processing";

/**
 * Máquina de estados do fluxo de upload/processamento.
 * Toda a regra de negócio fica no `core`; aqui só há orquestração de UI.
 */
export type ProcessingState =
  | { readonly phase: "idle"; readonly selectionError: AppError | null }
  | { readonly phase: "ready"; readonly file: File }
  | { readonly phase: "processing"; readonly file: File; readonly stages: StageStatusMap }
  | {
      /** Processamento terminou (análise completa, ou parcial se alguma etapa ainda não existir). */
      readonly phase: "done";
      readonly file: File;
      readonly stages: StageStatusMap;
      /** Resultado parcial do processamento (ex.: reconhecimento do formato). */
      readonly context: ProcessingContext;
    }
  | { readonly phase: "failed"; readonly file: File; readonly stages: StageStatusMap; readonly error: AppError };

type Action =
  | { type: "select"; file: File }
  | { type: "selectError"; error: AppError }
  | { type: "start" }
  | { type: "stage"; stage: StageId; status: StageStatus }
  | { type: "done"; context: ProcessingContext }
  | { type: "failed"; error: AppError }
  | { type: "backToReady" }
  | { type: "reset" };

const IDLE: ProcessingState = { phase: "idle", selectionError: null };

function reducer(state: ProcessingState, action: Action): ProcessingState {
  switch (action.type) {
    case "select":
      return state.phase === "processing" ? state : { phase: "ready", file: action.file };
    case "selectError":
      return state.phase === "processing" ? state : { phase: "idle", selectionError: action.error };
    case "start":
      return state.phase === "ready" || state.phase === "failed" || state.phase === "done"
        ? { phase: "processing", file: state.file, stages: initialStageStatuses() }
        : state;
    case "stage":
      return state.phase === "processing"
        ? { ...state, stages: { ...state.stages, [action.stage]: action.status } }
        : state;
    case "done":
      return state.phase === "processing"
        ? { phase: "done", file: state.file, stages: state.stages, context: action.context }
        : state;
    case "failed":
      return state.phase === "processing"
        ? { phase: "failed", file: state.file, stages: state.stages, error: action.error }
        : state;
    case "backToReady":
      return "file" in state ? { phase: "ready", file: state.file } : state;
    case "reset":
      return IDLE;
  }
}

interface Options {
  readonly processor: HistoryProcessor;
  readonly onCompleted: (result: AnalysisResult) => void;
  /** Histórico lido, mas a análise (etapas seguintes) ainda não existe. */
  readonly onHistoryParsed?: (history: AcademicHistory) => void;
}

export function useHistoryProcessing({ processor, onCompleted, onHistoryParsed }: Options) {
  const [state, dispatch] = useReducer(reducer, IDLE);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const selectFiles = useCallback(
    (files: ArrayLike<File> | null | undefined) => {
      try {
        const file = pickSingleFile(files);
        validateFileMetadata(file); // feedback imediato; assinatura é checada no pipeline
        dispatch({ type: "select", file });
        processor.warmUp?.(); // começa a carregar o leitor de PDF enquanto o aluno confere o arquivo
      } catch (raw) {
        const error = toAppError(raw);
        logEvent("info", "upload.selection_rejected", { code: error.code });
        dispatch({ type: "selectError", error });
      }
    },
    [processor],
  );

  const start = useCallback(async () => {
    if (state.phase !== "ready" && state.phase !== "failed" && state.phase !== "done") return;
    // Evita execução dupla (ex.: duplo clique antes do re-render).
    if (controllerRef.current) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    dispatch({ type: "start" });
    const startedAt = performance.now();

    const outcome = await processor.process(state.file, {
      signal: controller.signal,
      onStageChange: (stage, status) => {
        if (!controller.signal.aborted) dispatch({ type: "stage", stage, status });
      },
    });
    if (controllerRef.current === controller) controllerRef.current = null;
    const durationMs = Math.round(performance.now() - startedAt);

    if (outcome.status === "failed") {
      logEvent("warn", "processing.failed", {
        ...outcome.error.details, // diagnóstico técnico (só primitivos; o logger ainda filtra chaves sensíveis)
        code: outcome.error.code,
        stage: outcome.failedAt,
        durationMs,
      });
      if (outcome.error.code === "PROCESSING_ABORTED") dispatch({ type: "backToReady" });
      else dispatch({ type: "failed", error: outcome.error });
      return;
    }
    logEvent("info", "processing.finished", { status: outcome.status, durationMs });
    dispatch({ type: "done", context: outcome.context });
    if (outcome.status === "completed" && outcome.context.result) onCompleted(outcome.context.result);
    else if (outcome.context.history) onHistoryParsed?.(outcome.context.history);
  }, [state, processor, onCompleted, onHistoryParsed]);

  const cancel = useCallback(() => controllerRef.current?.abort(), []);
  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    dispatch({ type: "reset" });
  }, []);

  return { state, selectFiles, start, cancel, reset };
}

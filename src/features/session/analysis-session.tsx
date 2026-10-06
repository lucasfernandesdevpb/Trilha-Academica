"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { AcademicHistory, AnalysisResult } from "@/core/domain";

/**
 * Sessão da análise mantida SOMENTE em memória.
 *
 * Decisão de privacidade: não usamos localStorage/cookies/servidor para o
 * histórico. Recarregar a página apaga a análise. Quando houver login e
 * "histórico salvo", esta interface ganhará uma implementação persistente
 * (com consentimento) sem mudar os componentes que a consomem.
 */
interface AnalysisSession {
  /** Histórico interpretado. */
  readonly history: AcademicHistory | null;
  /** Análise completa: indicadores, nota e recomendações. */
  readonly result: AnalysisResult | null;
  readonly setHistory: (history: AcademicHistory) => void;
  readonly setResult: (result: AnalysisResult) => void;
  readonly clear: () => void;
}

const AnalysisSessionContext = createContext<AnalysisSession | null>(null);

export function AnalysisSessionProvider({ children }: { children: ReactNode }) {
  const [history, setHistoryState] = useState<AcademicHistory | null>(null);
  const [result, setResultState] = useState<AnalysisResult | null>(null);
  const value = useMemo<AnalysisSession>(
    () => ({
      history: result?.history ?? history,
      result,
      setHistory: (next) => {
        setResultState(null);
        setHistoryState(next);
      },
      setResult: (next) => {
        setHistoryState(next.history);
        setResultState(next);
      },
      clear: () => {
        setHistoryState(null);
        setResultState(null);
      },
    }),
    [history, result],
  );
  return <AnalysisSessionContext.Provider value={value}>{children}</AnalysisSessionContext.Provider>;
}

export function useAnalysisSession(): AnalysisSession {
  const ctx = useContext(AnalysisSessionContext);
  if (!ctx) throw new Error("useAnalysisSession deve ser usado dentro de <AnalysisSessionProvider>");
  return ctx;
}

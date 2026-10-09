"use client";

import { ChartNoAxesCombined, Upload } from "lucide-react";
import { useMemo } from "react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { analyzeHistory } from "@/core/analysis";
import { useAnalysisSession } from "@/features/session/analysis-session";
import { HistoryReview } from "./history-review/history-review";

/**
 * Ponto de entrada da análise: painel, recomendações, disciplinas e dados lidos — ou o estado vazio.
 */
export function AnalysisView() {
  const session = useAnalysisSession();
  // Sem resultado pronto (ex.: só o histórico lido), os indicadores são calculados aqui — função pura e rápida.
  const result = useMemo(
    () => session.result ?? (session.history ? analyzeHistory(session.history) : null),
    [session.result, session.history],
  );

  if (result)
    return (
      <HistoryReview
        history={result.history}
        indicators={result.indicators}
        score={result.score}
        recommendations={result.recommendations}
      />
    );

  return (
    <EmptyState
      headingLevel="h1"
      icon={ChartNoAxesCombined}
      title="Ainda não há nenhuma análise aqui"
      description={
        <>
          Envie o seu histórico do SIGAA em PDF para ver a leitura do seu percurso. Por privacidade, a análise fica só
          nesta aba e desaparece quando você recarrega a página.
        </>
      }
      action={
        <ButtonLink href="/" size="lg">
          <Upload aria-hidden className="size-4" />
          Enviar histórico
        </ButtonLink>
      }
    />
  );
}

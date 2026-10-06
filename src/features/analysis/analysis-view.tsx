"use client";

import { ChartNoAxesCombined, Upload } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useAnalysisSession } from "@/features/session/analysis-session";
import { HistoryReview } from "./history-review/history-review";

/**
 * Ponto de entrada do dashboard. Na Etapa 1 só existe o estado vazio;
 * cards, gráficos e recomendações chegam nas Etapas 5 e 6.
 */
export function AnalysisView() {
  const { result, history } = useAnalysisSession();

  if (!result && history) return <HistoryReview history={history} />;

  if (!result) {
    return (
      <EmptyState
        headingLevel="h1"
        icon={ChartNoAxesCombined}
        title="Nenhuma análise por aqui ainda"
        description={
          <>
            Envie seu histórico do SIGAA em PDF para ver seus indicadores, gráficos e recomendações. Por privacidade, a
            análise fica só nesta aba e some ao recarregar a página.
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

  // Etapa 5: dashboard completo.
  return null;
}

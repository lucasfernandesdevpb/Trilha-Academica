/**
 * Parâmetros da análise. São escolhas do aplicativo (não regras oficiais) e estão
 * documentados em docs/METRICS.md. Alterar aqui muda a análise inteira de forma consistente.
 */
export const ANALYSIS_PARAMS = {
  /** Mínimo de períodos com notas para calcular tendência. */
  minTermsForTrend: 3,
  /** |inclinação| abaixo disso (pontos de nota por período) = desempenho estável. */
  stableSlopeBand: 0.15,
  /** Queda da média ponderada entre períodos consecutivos considerada significativa (pontos). */
  significantDrop: 1.5,
  /** Quantidade de disciplinas em "melhores" e "piores" desempenhos. */
  highlightCount: 3,
} as const;

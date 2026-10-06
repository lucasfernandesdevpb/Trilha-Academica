import type { ScoreBand, ScoreCategoryId } from "../domain";

/**
 * Parâmetros da nota de desempenho e das recomendações. São CONVENÇÕES do aplicativo,
 * documentadas em docs/METRICS.md e mostradas ao aluno — não critérios oficiais.
 */

/** Pesos das categorias na nota geral (somam 1). */
export const SCORE_WEIGHTS: Record<ScoreCategoryId, number> = {
  performance: 0.35,
  approval: 0.2,
  progress: 0.2,
  evolution: 0.15,
  regularity: 0.1,
};

export const SCORE_PARAMS = {
  /** Evolução: nota com médias estáveis (inclinação 0). */
  evolutionBase: 7,
  /** Evolução: pontos de nota por ponto de inclinação (por período). +0,5/período → 10; −0,5 → 4. */
  evolutionPerPoint: 6,
  /** Regularidade: pontos de nota perdidos por ponto de desvio-padrão das médias por período. */
  regularityPenaltyPerSd: 2.5,
  /** Regularidade: períodos com nota necessários. */
  minTermsForRegularity: 3,
  /** Ritmo: nota no prazo máximo (10 até o mínimo; cai linearmente até este valor no máximo). */
  progressAtMax: 5,
  /** Nota geral: exige o desempenho nas notas e pelo menos este número de categorias. */
  minCategoriesForOverall: 3,
} as const;

/** Faixas da nota geral (limite inferior inclusivo). */
export const SCORE_BANDS: readonly { readonly band: ScoreBand; readonly from: number; readonly label: string }[] = [
  { band: "excellent", from: 8.5, label: "Excelente" },
  { band: "good", from: 7, label: "Bom" },
  { band: "fair", from: 5, label: "Regular" },
  { band: "attention", from: 0, label: "Pede atenção" },
];

export const RECOMMENDATION_PARAMS = {
  /** Trancamentos a partir dos quais vira recomendação de organização. */
  manyLocks: 2,
  /** Nota mínima para uma disciplina aparecer como ponto forte. */
  strengthGrade: 8,
  /** Diferença (pontos) entre média recente e CRA para gerar sinal. */
  recentVsCraGap: 0.5,
  /** Mínimo de disciplinas com resultado final para destacar "nenhuma reprovação". */
  minAttemptsNoFailures: 3,
} as const;

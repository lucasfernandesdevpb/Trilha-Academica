import type {
  AcademicHistory,
  Indicators,
  PerformanceScore,
  Recommendation,
  RecommendationKind,
  RecommendationPriority,
} from "../domain";
import { RULES, type Rule } from "./rules";
import { computeScore } from "./score";

const PRIORITY_ORDER: Record<RecommendationPriority, number> = { high: 0, medium: 1, low: 2 };
const KIND_ORDER: Record<RecommendationKind, number> = { attention: 0, organization: 1, evolution: 2, strength: 3 };

/** Aplica as regras e ordena: prioridade (alta → baixa), depois tipo (atenção → pontos fortes). Ordenação estável. */
export function recommend(
  history: AcademicHistory,
  indicators: Indicators,
  rules: readonly Rule[] = RULES,
): Recommendation[] {
  return rules
    .map((rule) => rule({ history, indicators }))
    .filter((r): r is Recommendation => r !== null && r.evidence.length > 0)
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
}

/** Avaliação completa: nota de desempenho + recomendações. Função pura. */
export function assess(
  history: AcademicHistory,
  indicators: Indicators,
): { score: PerformanceScore; recommendations: Recommendation[] } {
  return { score: computeScore(indicators), recommendations: recommend(history, indicators) };
}

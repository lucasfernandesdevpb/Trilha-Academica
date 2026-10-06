import type { AcademicHistory } from "./history";
import type { Field } from "./field";
import type { TermId } from "./term";

/**
 * Tipos de saída da análise (Etapas 4–6). Definidos já na Etapa 1 para fixar
 * o contrato entre camadas; as implementações chegam nas etapas seguintes.
 */

export type CraSource =
  | { readonly kind: "official" } // impresso no histórico
  | { readonly kind: "estimated"; readonly formula: string }; // calculado, nunca apresentado como oficial

export interface CraValue {
  readonly value: number;
  readonly source: CraSource;
}

export interface TermPerformance {
  readonly term: TermId;
  readonly averageGrade: Field<number>;
  readonly approved: number;
  readonly failed: number;
  readonly workloadHours: number;
}

export interface Indicators {
  readonly cra: Field<CraValue>;
  readonly averageGrade: Field<number>;
  readonly taken: number;
  readonly approved: number;
  readonly failed: number;
  readonly failedByAttendance: number;
  readonly pending: number;
  readonly inProgress: number;
  readonly approvalRate: Field<number>; // 0–1
  readonly failureRate: Field<number>; // 0–1
  readonly completedWorkloadHours: number;
  readonly pendingWorkloadHours: Field<number>;
  readonly completedCredits: Field<number>;
  readonly courseProgress: Field<number>; // 0–1
  readonly byTerm: readonly TermPerformance[];
}

export type RecommendationKind = "strength" | "attention" | "organization" | "evolution";

export interface Recommendation {
  readonly id: string;
  readonly kind: RecommendationKind;
  readonly title: string;
  readonly message: string;
  /** Dados que sustentam a recomendação (rastreabilidade — nunca afirmar sem evidência). */
  readonly evidence: readonly string[];
}

export type ScoreCategoryId = "performance" | "approval" | "evolution" | "regularity" | "progress";

export interface ScoreCategory {
  readonly id: ScoreCategoryId;
  readonly label: string;
  readonly score: Field<number>; // 0–10
  readonly explanation: string;
}

export interface PerformanceScore {
  readonly overall: Field<number>; // 0–10
  readonly categories: readonly ScoreCategory[];
}

/** Resultado final consumido pelo dashboard. */
export interface AnalysisResult {
  readonly history: AcademicHistory;
  readonly indicators: Indicators;
  readonly score: PerformanceScore;
  readonly recommendations: readonly Recommendation[];
  readonly generatedAt: string; // ISO
}

import type { DisciplineStatus } from "./discipline";
import type { AcademicHistory } from "./history";
import type { Field } from "./field";
import type { CraRule } from "./rules";
import type { TermId } from "./term";

/**
 * Saída da análise (Etapa 4). Todo número tem PROCEDÊNCIA explícita:
 * - "official": impresso no histórico;
 * - "calculated": contagem/soma direta e exata dos dados lidos;
 * - "estimated": depende de uma suposição (ex.: fórmula do CRA) — nunca é apresentado como oficial.
 * As definições de cada indicador estão em docs/METRICS.md.
 */
export type Provenance = "official" | "calculated" | "estimated";

export interface Measure<T = number> {
  readonly value: T;
  readonly provenance: Provenance;
  /** Como o valor foi obtido, em linguagem simples (exibido ao aluno). */
  readonly basis: string;
}

export type Metric<T = number> = Field<Measure<T>>;

export interface CraValue {
  readonly value: number;
  readonly provenance: "official" | "estimated";
  /** Presente quando estimado: a regra usada (fórmula explícita). */
  readonly rule?: CraRule;
  /** Casas decimais como impresso no histórico (o oficial nunca é arredondado na exibição). */
  readonly decimals?: number;
}

/**
 * Quando há CRA oficial E regra conhecida: comparação entre o oficial e o recálculo pela regra.
 * Serve para dizer ao aluno o quanto as estimativas (ex.: CRA acumulado por período) se afastam do oficial.
 */
export interface CraConsistency {
  readonly official: number;
  readonly recalculated: number;
  readonly difference: number; // recalculado − oficial
  readonly rule: CraRule;
}

export interface StatusCounts {
  /** Matrículas com resultado final (aprovado ou reprovado). Repetições contam de novo. */
  readonly attempts: number;
  readonly approved: number;
  readonly failed: number;
  readonly failedByGrade: number;
  /** Reprovações que envolvem frequência (por falta, ou por nota e falta). */
  readonly failedByAttendance: number;
  readonly inProgress: number;
  readonly pending: number;
  readonly locked: number;
  readonly exempted: number;
  readonly other: number;
  /** Componentes DISTINTOS (por código) aprovados ou dispensados — sem contar repetições. */
  readonly completedComponents: number;
}

/** Faixa do histograma de notas: [from, to) — a última inclui o 10. */
export interface GradeBin {
  readonly from: number;
  readonly to: number;
  readonly count: number;
}

export interface TermPerformance {
  readonly term: TermId;
  /** Média simples das notas finais do período. */
  readonly averageGrade: Field<number>;
  /** Média ponderada pela CH das notas finais do período. */
  readonly weightedAverage: Field<number>;
  /** CRA acumulado ESTIMADO ao fim do período (mesma regra da estimativa do CRA). */
  readonly cumulativeCraEstimate: Field<number>;
  readonly attempts: number;
  readonly approved: number;
  readonly failed: number;
  readonly locked: number;
  readonly inProgress: number;
  readonly approvedWorkloadHours: number;
}

export interface GradedDiscipline {
  readonly disciplineId: string;
  readonly code: string;
  readonly name: string;
  readonly term: TermId | null;
  readonly grade: number;
  readonly status: DisciplineStatus;
}

export interface DifficultyItem {
  readonly code: string;
  readonly name: string;
  readonly attempts: number;
  readonly failures: number;
  /** Aprovado depois de reprovar? */
  readonly approvedLater: boolean;
  readonly inProgress: boolean;
}

export type TrendDirection = "up" | "down" | "stable";

export interface Trend {
  readonly direction: TrendDirection;
  /** Variação média da nota por período (inclinação da reta de tendência), arredondada a 2 casas. */
  readonly slopePerTerm: number;
  readonly termsConsidered: number;
  /** Média dos primeiros períodos considerados (terço inicial, ao menos 1). */
  readonly earlyAverage: number;
  /** Média dos períodos mais recentes (terço final, ao menos 1). */
  readonly recentAverage: number;
  /** Quantos períodos entram em cada ponta da comparação. */
  readonly windowSize: number;
}

export interface TermDrop {
  readonly from: TermId;
  readonly to: TermId;
  readonly drop: number;
}

/**
 * - within_regular: concluiria até o número MÍNIMO de períodos do curso;
 * - within_max: concluiria depois do mínimo, mas dentro do MÁXIMO;
 * - beyond_max: mantendo o ritmo, passaria do máximo;
 * - unknown: o histórico não informa mínimo/máximo.
 */
export type PaceStatus = "within_regular" | "within_max" | "beyond_max" | "unknown";

export interface Pace {
  readonly currentPeriod: number;
  /** Períodos já concluídos (o atual não conta se houver disciplinas em andamento). */
  readonly completedPeriods: number;
  readonly minPeriods?: number;
  readonly maxPeriods?: number;
  /** Horas integralizadas por período já concluído. */
  readonly hoursPerPeriod: number;
  /** Períodos que ainda faltariam mantendo o ritmo (estimativa). */
  readonly projectedRemainingPeriods: number;
  /** Período em que concluiria mantendo o ritmo (estimativa). */
  readonly projectedFinalPeriod: number;
  readonly status: PaceStatus;
}

export interface Indicators {
  readonly cra: Field<CraValue>;
  readonly craConsistency: Field<CraConsistency>;
  readonly counts: StatusCounts;
  readonly averageGrade: Metric;
  readonly weightedAverage: Metric;
  readonly approvalRate: Metric; // 0–1
  readonly failureRate: Metric; // 0–1
  readonly workload: {
    readonly required: Metric;
    readonly completed: Metric;
    readonly pending: Metric;
  };
  readonly courseProgress: Metric; // 0–1
  readonly gradeDistribution: readonly GradeBin[];
  readonly best: readonly GradedDiscipline[];
  readonly worst: readonly GradedDiscipline[];
  readonly byTerm: readonly TermPerformance[];
  readonly trend: Field<Trend>;
  readonly drops: readonly TermDrop[];
  readonly difficulties: readonly DifficultyItem[];
  readonly pace: Metric<Pace>;
}

export type RecommendationKind = "attention" | "organization" | "evolution" | "strength";
export type RecommendationPriority = "high" | "medium" | "low";

export interface Recommendation {
  /** Identificador estável da regra (ex.: "unresolved-failures"). */
  readonly id: string;
  readonly kind: RecommendationKind;
  readonly priority: RecommendationPriority;
  readonly title: string;
  readonly message: string;
  /** Dados do histórico que sustentam a recomendação (rastreabilidade — nunca afirmar sem evidência). */
  readonly evidence: readonly string[];
}

export type ScoreCategoryId = "performance" | "approval" | "evolution" | "regularity" | "progress";

export interface ScoreCategory {
  readonly id: ScoreCategoryId;
  readonly label: string;
  /** Peso na nota geral (soma 1 entre todas as categorias). */
  readonly weight: number;
  /** 0–10, arredondada a 1 casa; `missing` com o motivo quando faltam dados. */
  readonly score: Field<number>;
  /** Como a nota foi obtida, com os números usados. */
  readonly explanation: string;
  /** Usa algum dado estimado (CRA estimado, ritmo projetado)? */
  readonly usesEstimate: boolean;
}

export type ScoreBand = "excellent" | "good" | "fair" | "attention";

export interface PerformanceScore {
  /** 0–10, média ponderada das categorias disponíveis (pesos renormalizados). Indicador do app, NÃO oficial. */
  readonly overall: Field<{ readonly value: number; readonly band: ScoreBand; readonly coverage: number }>;
  readonly categories: readonly ScoreCategory[];
}

/** Resultado consumido pelo dashboard. */
export interface AnalysisResult {
  readonly history: AcademicHistory;
  readonly indicators: Indicators;
  readonly score: PerformanceScore;
  readonly recommendations: readonly Recommendation[];
  readonly generatedAt: string; // ISO
}

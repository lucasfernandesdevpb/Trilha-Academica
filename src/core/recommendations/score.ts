import {
  found,
  missing,
  type Field,
  type Indicators,
  type PerformanceScore,
  type ScoreBand,
  type ScoreCategory,
} from "../domain";
import { SCORE_BANDS, SCORE_PARAMS, SCORE_WEIGHTS } from "./constants";
import { clamp, dec, pct, round, signed } from "./text";

/**
 * NOTA DE DESEMPENHO (0–10) — indicador do aplicativo, não oficial.
 * Cinco categorias com fórmula explícita; cada uma fica indisponível (com o motivo) quando
 * faltam dados. A nota geral é a média ponderada das categorias disponíveis, calculada a
 * partir das notas JÁ ARREDONDADAS de cada categoria (o aluno consegue refazer a conta).
 * Definições completas: docs/METRICS.md.
 */

type Draft = { score: Field<number>; explanation: string; usesEstimate: boolean };

const ok = (raw: number, explanation: string, usesEstimate = false): Draft => ({
  score: found(round(clamp(raw), 1)),
  explanation,
  usesEstimate,
});
const unavailable = (reason: string, explanation: string): Draft => ({
  score: missing(reason),
  explanation,
  usesEstimate: false,
});

/** Desempenho nas notas = CRA (oficial ou estimado); sem CRA, a média ponderada; sem ela, a média simples. */
export function performanceCategory(i: Indicators): Draft {
  if (i.cra.status === "found") {
    const { value, provenance, decimals } = i.cra.value;
    const official = provenance === "official";
    return ok(
      value,
      `Igual ao seu CRA ${official ? "oficial" : "estimado"} (${dec(value, decimals ?? 2)}), que já está na escala de 0 a 10.`,
      !official,
    );
  }
  if (i.weightedAverage.status === "found")
    return ok(
      i.weightedAverage.value.value,
      `O histórico não informa o CRA; usamos a média ponderada das notas finais (${dec(i.weightedAverage.value.value, 2)}).`,
    );
  if (i.averageGrade.status === "found")
    return ok(
      i.averageGrade.value.value,
      `Sem CRA nem carga horária; usamos a média simples das notas finais (${dec(i.averageGrade.value.value, 2)}).`,
    );
  return unavailable("nenhuma nota final no histórico", "Baseada no CRA ou, sem ele, na média das notas finais.");
}

/** Aprovação = taxa de aprovação × 10. */
export function approvalCategory(i: Indicators): Draft {
  if (i.approvalRate.status !== "found")
    return unavailable(i.approvalRate.reason ?? "nenhuma disciplina com resultado final", "Taxa de aprovação × 10.");
  const rate = i.approvalRate.value.value;
  return ok(rate * 10, `Taxa de aprovação de ${pct(rate)} × 10 (${i.approvalRate.value.basis.replace(/\.$/, "")}).`);
}

/** Evolução = 7 + 6 × inclinação da tendência (pontos por período), limitada a 0–10. */
export function evolutionCategory(i: Indicators): Draft {
  const { evolutionBase: base, evolutionPerPoint: k } = SCORE_PARAMS;
  const rule = `Parte de ${base} (médias estáveis) e soma ${dec(k / 10, 1)} por décimo de ponto que a média sobe (ou tira, se cai) a cada período`;
  if (i.trend.status !== "found") return unavailable(i.trend.reason ?? "tendência indisponível", `${rule}.`);
  const slope = i.trend.value.slopePerTerm;
  return ok(
    base + k * slope,
    `${rule}: inclinação de ${signed(slope)} ponto por período em ${i.trend.value.termsConsidered} períodos (limitada a 0–10).`,
  );
}

/** Desvio-padrão populacional. */
export function standardDeviation(values: readonly number[]): number {
  const m = values.reduce((s, v) => s + v, 0) / values.length;
  return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / values.length);
}

/** Regularidade = 10 − 2,5 × desvio-padrão das médias por período. */
export function regularityCategory(i: Indicators): Draft {
  const { regularityPenaltyPerSd: k, minTermsForRegularity: min } = SCORE_PARAMS;
  const rule = `10 menos ${dec(k, 1)} por ponto de desvio-padrão entre as médias dos períodos (10 = todas iguais)`;
  const averages = i.byTerm.flatMap((t) => (t.weightedAverage.status === "found" ? [t.weightedAverage.value] : []));
  if (averages.length < min) return unavailable(`são necessários ao menos ${min} períodos com notas`, `${rule}.`);
  const sd = standardDeviation(averages);
  return ok(10 - k * sd, `${rule}: desvio-padrão de ${dec(sd, 2)} ponto em ${averages.length} períodos.`);
}

/**
 * Ritmo = posição da conclusão projetada entre os prazos do curso:
 * 10 até o prazo mínimo; cai linearmente até 5 no prazo máximo; continua caindo no mesmo passo depois dele.
 */
export function progressCategory(i: Indicators): Draft {
  const rule = `10 até o prazo mínimo, ${SCORE_PARAMS.progressAtMax} no prazo máximo, menos depois dele`;
  if (i.pace.status !== "found")
    return unavailable(i.pace.reason ?? "ritmo indisponível", `Conclusão projetada mantendo o ritmo atual: ${rule}.`);
  const p = i.pace.value.value;
  if (p.projectedRemainingPeriods === 0) return ok(10, "A carga horária exigida já está integralizada.", true);
  if (p.minPeriods === undefined || p.maxPeriods === undefined)
    return unavailable(
      "o histórico não informa os prazos mínimo e máximo do curso",
      `Conclusão projetada mantendo o ritmo atual: ${rule}.`,
    );
  const { minPeriods: min, maxPeriods: max, projectedFinalPeriod: at } = p;
  const span = Math.max(1, max - min);
  const atMax = SCORE_PARAMS.progressAtMax;
  const raw = at <= min ? 10 : 10 - ((10 - atMax) * (at - min)) / span;
  return ok(
    raw,
    `Conclusão projetada no ${at}º período (mínimo ${min}, máximo ${max}), mantendo ${p.hoursPerPeriod} h por período: ${rule}. É uma estimativa.`,
    true,
  );
}

const LABELS: Record<ScoreCategory["id"], string> = {
  performance: "Desempenho nas notas",
  approval: "Aprovação",
  progress: "Ritmo de integralização",
  evolution: "Evolução",
  regularity: "Regularidade",
};

export function scoreBand(value: number): ScoreBand {
  return (SCORE_BANDS.find((b) => value >= b.from) ?? SCORE_BANDS.at(-1)!).band;
}

export const scoreBandLabel = (band: ScoreBand) => SCORE_BANDS.find((b) => b.band === band)!.label;

export function computeScore(i: Indicators): PerformanceScore {
  const drafts: Record<ScoreCategory["id"], Draft> = {
    performance: performanceCategory(i),
    approval: approvalCategory(i),
    progress: progressCategory(i),
    evolution: evolutionCategory(i),
    regularity: regularityCategory(i),
  };
  const categories: ScoreCategory[] = (Object.keys(SCORE_WEIGHTS) as ScoreCategory["id"][]).map((id) => ({
    id,
    label: LABELS[id],
    weight: SCORE_WEIGHTS[id],
    ...drafts[id],
  }));

  const available = categories.filter((c) => c.score.status === "found");
  if (drafts.performance.score.status !== "found")
    return { overall: missing("sem notas finais no histórico não há como avaliar o desempenho"), categories };
  if (available.length < SCORE_PARAMS.minCategoriesForOverall)
    return {
      overall: missing(
        `só ${available.length} de 5 categorias puderam ser calculadas (mínimo ${SCORE_PARAMS.minCategoriesForOverall})`,
      ),
      categories,
    };
  const weightSum = available.reduce((s, c) => s + c.weight, 0);
  const value = round(
    available.reduce((s, c) => s + c.weight * (c.score.status === "found" ? c.score.value : 0), 0) / weightSum,
    1,
  );
  return { overall: found({ value, band: scoreBand(value), coverage: round(weightSum, 2) }), categories };
}

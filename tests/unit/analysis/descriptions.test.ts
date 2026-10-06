import { describe, expect, it } from "vitest";
import { gradeTrend } from "@/core/analysis";
import { found, missing, type Pace, type TermPerformance } from "@/core/domain";
import {
  describeCraConsistency,
  describePace,
  describeTrend,
  points,
  TREND_LABEL,
} from "@/features/analysis/indicators/descriptions";
import { formatPercent, formatSigned, plural } from "@/lib/format";

const terms = (values: number[]): TermPerformance[] =>
  values.map((v, i) => ({
    term: `${2020 + i}.1` as TermPerformance["term"],
    averageGrade: found(v),
    weightedAverage: found(v),
    cumulativeCraEstimate: found(v),
    attempts: 1,
    approved: 1,
    failed: 0,
    locked: 0,
    inProgress: 0,
    approvedWorkloadHours: 60,
  }));

describe("tendência: classificação coerente com o valor exibido", () => {
  // Valores fictícios com inclinação real 0,1517 (exibida como +0,15).
  const BORDERLINE = [6.0, 6.4, 6.1, 6.5, 6.6, 6.4, 7.2, 7.0, 7.3];

  it("inclinação 0,1517 é exibida como +0,15 → 'estável' (regressão: antes dizia 'em alta: +0,15')", () => {
    const t = gradeTrend(terms(BORDERLINE));
    expect(t).toMatchObject({ value: { slopePerTerm: 0.15, direction: "stable", termsConsidered: 9, windowSize: 3 } });
    // Terço inicial (6,0+6,4+6,1)/3 = 6,17; terço final (7,2+7,0+7,3)/3 = 7,17
    expect(t).toMatchObject({ value: { earlyAverage: 6.17, recentAverage: 7.17 } });
  });
  it("texto descreve direção, inclinação e a comparação início × recente", () => {
    expect(describeTrend(gradeTrend(terms(BORDERLINE)))).toBe(
      "Médias por período estáveis (+0,15 ponto por período, em média, ao longo de 9 períodos): média 6,17 nos 3 primeiros períodos e 7,17 nos 3 últimos.",
    );
  });
  it("janela de 1 período quando há só 3 pontos", () =>
    expect(describeTrend(gradeTrend(terms([6, 7, 8])))).toContain("média 6,00 no primeiro período e 8,00 no último"));
  it("indisponível → explica o motivo", () =>
    expect(describeTrend(missing("poucos períodos"))).toBe("Tendência não calculada: poucos períodos."));
});

describe("ritmo e consistência do CRA", () => {
  const pace = (p: Partial<Pace>) =>
    found({
      value: {
        currentPeriod: 10,
        completedPeriods: 9,
        hoursPerPeriod: 287,
        projectedRemainingPeriods: 2,
        projectedFinalPeriod: 11,
        status: "within_max" as const,
        minPeriods: 8,
        maxPeriods: 12,
        ...p,
      },
      provenance: "estimated" as const,
      basis: "",
    });
  it("descreve a projeção e os limites", () =>
    expect(describePace(pace({}))).toBe(
      "Mantendo o ritmo atual, a conclusão seria por volta do 11º período — depois do prazo mínimo, mas dentro do prazo máximo (mínimo 8, máximo 12).",
    ));
  it("já integralizado", () =>
    expect(describePace(pace({ projectedRemainingPeriods: 0 }))).toBe(
      "A carga horária exigida já está integralizada.",
    ));
  it("aviso de consistência só quando há diferença", () => {
    const rule = { formula: "", statuses: [], weight: "workload" as const, source: "document" as const };
    expect(describeCraConsistency(found({ official: 7.1, recalculated: 7.25, difference: 0.15, rule }))).toContain(
      "chegamos a 7,25, e não a 7,10",
    );
    expect(describeCraConsistency(found({ official: 7, recalculated: 7, difference: 0, rule }))).toBeNull();
    expect(describeCraConsistency(missing())).toBeNull();
  });
});

describe("concordância", () => {
  it("pontos segue a parte inteira", () => {
    expect(points(1.5)).toBe("1,5 ponto");
    expect(points(2.1)).toBe("2,1 pontos");
    expect(points(0.5)).toBe("0,5 ponto");
  });
  it("rótulos concordam com 'médias'", () =>
    expect(Object.values(TREND_LABEL)).toEqual(["em alta", "em queda", "estáveis"]));
});

describe("formatação", () => {
  it("plural", () => {
    expect(plural(1, "aprovação", "aprovações")).toBe("1 aprovação");
    expect(plural(0, "aprovação", "aprovações")).toBe("0 aprovações");
    expect(plural(1000, "hora", "horas")).toBe("1.000 horas");
  });
  it("porcentagem e sinal", () => {
    expect(formatPercent(0.913, 1)).toBe("91,3%");
    expect(formatPercent(0.86)).toBe("86%");
    expect(formatSigned(0.154)).toBe("+0,15");
    expect(formatSigned(-0.5, 1)).toBe("−0,5");
    expect(formatSigned(0)).toBe("0,00");
  });
});

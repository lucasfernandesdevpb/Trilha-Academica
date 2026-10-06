// @vitest-environment node
import { describe, expect, it } from "vitest";
import { computeIndicators } from "@/core/analysis";
import { found } from "@/core/domain";
import { computeScore, SCORE_WEIGHTS, scoreBand, standardDeviation } from "@/core/recommendations";
import { disc, makeHistory } from "../../helpers/history";

const one = (grade: number, term: string, status: "approved" | "failed_grade" = "approved") =>
  disc(status, { grade, hours: 60, term });
const cat = (s: ReturnType<typeof computeScore>, id: string) => s.categories.find((c) => c.id === id)!;
const val = (s: ReturnType<typeof computeScore>, id: string) => {
  const c = cat(s, id).score;
  return c.status === "found" ? c.value : null;
};

describe("nota de desempenho — categorias (valores calculados à mão)", () => {
  it("pesos somam 1", () => {
    expect(Object.values(SCORE_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it("desempenho = CRA oficial (arredondado a 1 casa); estimado é marcado; sem CRA usa a média", () => {
    const official = computeScore(computeIndicators(makeHistory([one(7, "2021.1")], { cra: 7.45 })));
    expect(val(official, "performance")).toBe(7.5);
    expect(cat(official, "performance").usesEstimate).toBe(false);
    expect(cat(official, "performance").explanation).toContain("CRA oficial (7,45)");

    const estimated = computeScore(computeIndicators(makeHistory([one(6, "2021.1"), one(8, "2021.2")])));
    expect(val(estimated, "performance")).toBe(7);
    expect(cat(estimated, "performance").usesEstimate).toBe(true);

    // sem carga horária: sem CRA e sem média ponderada → média simples
    const simple = computeScore(
      computeIndicators(makeHistory([disc("approved", { grade: 9 }), disc("approved", { grade: 6 })])),
    );
    expect(val(simple, "performance")).toBe(7.5);
    expect(cat(simple, "performance").explanation).toContain("média simples");

    const none = computeScore(computeIndicators(makeHistory([disc("pending")])));
    expect(cat(none, "performance").score).toEqual({ status: "missing", reason: "nenhuma nota final no histórico" });
  });

  it("aprovação = taxa × 10: 3 de 4 → 7,5", () => {
    const s = computeScore(
      computeIndicators(
        makeHistory([one(7, "2021.1"), one(8, "2021.1"), one(9, "2021.2"), one(2, "2021.2", "failed_grade")]),
      ),
    );
    expect(val(s, "approval")).toBe(7.5);
    expect(cat(s, "approval").explanation).toContain("75,0%");
  });

  it("evolução = 7 + 6 × inclinação, limitada a 0–10", () => {
    const evo = (grades: number[]) =>
      val(computeScore(computeIndicators(makeHistory(grades.map((g, i) => one(g, `202${i}.1`))))), "evolution");
    expect(evo([7, 7, 7])).toBe(7);
    expect(evo([8, 7.8, 7.6])).toBe(5.8); // −0,2/período
    expect(evo([6, 7, 8])).toBe(10); // +1 → 13, limitado
    expect(evo([9, 5, 1])).toBe(0); // −4 → −17, limitado
    const short = computeScore(computeIndicators(makeHistory([one(7, "2021.1"), one(8, "2021.2")])));
    expect(cat(short, "evolution").score).toMatchObject({
      status: "missing",
      reason: expect.stringContaining("3 períodos"),
    });
  });

  it("regularidade = 10 − 2,5 × desvio-padrão das médias por período", () => {
    expect(standardDeviation([6, 7, 8])).toBeCloseTo(Math.sqrt(2 / 3), 12);
    const s = computeScore(computeIndicators(makeHistory([one(6, "2021.1"), one(7, "2021.2"), one(8, "2022.1")])));
    expect(val(s, "regularity")).toBe(8); // 10 − 2,5 × 0,8165 = 7,96
    const flat = computeScore(computeIndicators(makeHistory([one(7, "2021.1"), one(7, "2021.2"), one(7, "2022.1")])));
    expect(val(flat, "regularity")).toBe(10);
  });

  it("ritmo: 10 até o mínimo; 5 no máximo; continua caindo depois; 0 no limite inferior", () => {
    const pace = (completed: number, pending: number) =>
      computeScore(
        computeIndicators(
          makeHistory([one(7, "2021.1")], {
            required: completed + pending,
            completed,
            pending,
            period: { current: 4, min: 8, max: 12 },
          }),
        ),
      );
    expect(val(pace(1500, 1500), "progress")).toBe(10); // 375 h/período → 4 restantes → 8º
    expect(val(pace(1200, 1800), "progress")).toBe(7.5); // 300 h → 6 → 10º: 10 − 5×2/4
    expect(val(pace(900, 2100), "progress")).toBe(2.5); // 225 h → 10 → 14º: 10 − 5×6/4
    expect(val(pace(400, 2600), "progress")).toBe(0); // 100 h → 26 → 30º: negativo, limitado
    expect(val(pace(3000, 0), "progress")).toBe(10);
    expect(cat(pace(1200, 1800), "progress").usesEstimate).toBe(true);

    const noLimits = computeScore(
      computeIndicators(
        makeHistory([one(7, "2021.1")], { required: 3000, completed: 300, pending: 2700, period: { current: 2 } }),
      ),
    );
    expect(cat(noLimits, "progress").score).toEqual({
      status: "missing",
      reason: "o histórico não informa os prazos mínimo e máximo do curso",
    });
  });
});

describe("nota geral", () => {
  it("renormaliza os pesos quando falta uma categoria (sem prazos → sem ritmo)", () => {
    // desempenho 7,0 (CRA estimado) · aprovação 10 · evolução 10 · regularidade 8,0
    // (0,35×7 + 0,2×10 + 0,15×10 + 0,1×8) / 0,8 = 6,75 / 0,8 = 8,4375 → 8,4
    const s = computeScore(computeIndicators(makeHistory([one(6, "2021.1"), one(7, "2021.2"), one(8, "2022.1")])));
    expect(s.overall).toEqual(found({ value: 8.4, band: "good", coverage: 0.8 }));
  });

  it("indisponível sem notas ou com menos de 3 categorias — com o motivo", () => {
    expect(computeScore(computeIndicators(makeHistory([disc("pending")]))).overall).toMatchObject({
      status: "missing",
      reason: expect.stringContaining("sem notas finais"),
    });
    // sem carga horária: só desempenho (média simples) e aprovação
    const two = computeScore(
      computeIndicators(
        makeHistory([disc("approved", { grade: 8, term: "2021.1" }), disc("approved", { grade: 7, term: "2021.2" })]),
      ),
    );
    expect(two.overall).toEqual({
      status: "missing",
      reason: "só 2 de 5 categorias puderam ser calculadas (mínimo 3)",
    });
  });

  it("faixas: limites inclusivos", () => {
    expect([10, 8.5, 8.4, 7, 6.9, 5, 4.9, 0].map(scoreBand)).toEqual([
      "excellent",
      "excellent",
      "good",
      "good",
      "fair",
      "fair",
      "attention",
      "attention",
    ]);
  });

  it("todas as categorias sempre presentes, na ordem dos pesos, com explicação", () => {
    const s = computeScore(computeIndicators(makeHistory([])));
    expect(s.categories.map((c) => c.id)).toEqual(["performance", "approval", "progress", "evolution", "regularity"]);
    for (const c of s.categories) expect(c.explanation.length).toBeGreaterThan(10);
  });
});

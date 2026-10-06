// @vitest-environment node
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { analyzeHistory, computeIndicators } from "@/core/analysis";
import type { Indicators } from "@/core/domain";
import { parseHistory } from "@/core/parsing";
import { recognizeHistory } from "@/core/recognition";
import { extractFixture, PRIVATE_REAL_HISTORY } from "../../helpers/pdf";

async function indicatorsOf(file: string) {
  const doc = await extractFixture(file);
  const history = parseHistory(doc, recognizeHistory(doc));
  return { history, i: computeIndicators(history) };
}

const value = (m: { status: string; value?: { value: number } }) => (m.status === "found" ? m.value!.value : NaN);

/** Propriedades que QUALQUER resultado precisa satisfazer. */
function checkInvariants(i: Indicators, disciplinesWithoutTerm: number) {
  const c = i.counts;
  expect(c.attempts).toBe(c.approved + c.failed);
  expect(c.failedByGrade).toBeLessThanOrEqual(c.failed);
  if (c.attempts > 0) expect(value(i.approvalRate) + value(i.failureRate)).toBeCloseTo(1, 10);
  // Soma por período = total (tentativas sem período não aparecem em nenhum período).
  expect(i.byTerm.reduce((s, t) => s + t.attempts, 0)).toBe(c.attempts - disciplinesWithoutTerm);
  for (const t of i.byTerm) {
    for (const f of [t.averageGrade, t.weightedAverage, t.cumulativeCraEstimate]) {
      if (f.status !== "found") continue;
      expect(f.value).toBeGreaterThanOrEqual(0);
      expect(f.value).toBeLessThanOrEqual(10);
    }
  }
  const p = value(i.courseProgress);
  if (!Number.isNaN(p)) {
    expect(p).toBeGreaterThanOrEqual(0);
    expect(p).toBeLessThanOrEqual(1);
  }
  // Melhores ≥ menores; sem sobreposição.
  if (i.best.length && i.worst.length)
    expect(Math.min(...i.best.map((b) => b.grade))).toBeGreaterThanOrEqual(Math.max(...i.worst.map((w) => w.grade)));
  expect(i.best.filter((b) => i.worst.some((w) => w.disciplineId === b.disciplineId))).toEqual([]);
  // Todas as dificuldades têm reprovação.
  for (const d of i.difficulties) expect(d.failures).toBeGreaterThan(0);
}

describe("histórico sintético — valores calculados à mão", async () => {
  const { history, i } = await indicatorsOf("sigaa-sintetico.pdf");

  it("CRA oficial (7,45) tem prioridade; recálculo genérico 6,92 e diferença −0,53 informados", () => {
    expect(i.cra).toEqual({ status: "found", value: { value: 7.45, provenance: "official", decimals: 2 } });
    expect(i.craConsistency).toMatchObject({
      value: { official: 7.45, recalculated: 6.92, difference: -0.53, rule: { source: "generic" } },
    });
  });
  it("contagens, médias e taxas", () => {
    expect(i.counts).toEqual({
      attempts: 9,
      approved: 7,
      failed: 2,
      failedByGrade: 1,
      failedByAttendance: 1,
      inProgress: 1,
      pending: 2,
      locked: 1,
      exempted: 1,
      other: 0,
      completedComponents: 8, // 7 códigos aprovados distintos + 1 dispensada
    });
    expect(value(i.averageGrade)).toBe(7.08); // 63,7 / 9
    expect(value(i.weightedAverage)).toBe(6.92); // 4152 / 600
    expect(value(i.approvalRate)).toBeCloseTo(7 / 9, 10);
  });
  it("carga horária oficial e progresso 480/3000 = 16%", () => {
    expect(i.workload.completed).toMatchObject({ value: { value: 480, provenance: "official" } });
    expect(value(i.courseProgress)).toBeCloseTo(0.16, 10);
  });
  it("por período: médias ponderadas e CRA acumulado estimado", () => {
    expect(
      i.byTerm.map((t) => [
        t.term,
        t.weightedAverage.status === "found" ? t.weightedAverage.value : null,
        t.cumulativeCraEstimate.status === "found" ? t.cumulativeCraEstimate.value : null,
      ]),
    ).toEqual([
      ["2021.1", 6.23, 6.23], // 1308/210
      ["2021.2", 6.37, 6.3], // 1338/210 ; 2646/420
      ["2022.1", 8.37, 6.92], // 1506/180 ; 4152/600
      ["2026.1", null, 6.92], // só em andamento
    ]);
  });
  it("tendência em alta (inclinação 1,07), sem quedas", () => {
    expect(i.trend).toMatchObject({ value: { direction: "up", slopePerTerm: 1.07, termsConsidered: 3 } });
    expect(i.drops).toEqual([]);
  });
  it("destaques e reprovações", () => {
    expect(i.best.map((b) => [b.code, b.grade])).toEqual([
      ["EX0303", 9.5],
      ["EX0201", 9.1],
      ["EX0101", 8.5],
    ]);
    expect(i.worst.map((b) => [b.code, b.grade])).toEqual([
      ["EX0202", 3],
      ["EX0102", 4.2],
      ["EX0102", 6.8],
    ]);
    expect(i.difficulties.map((d) => [d.code, d.failures, d.attempts, d.approvedLater])).toEqual([
      ["EX0102", 1, 2, true],
      ["EX0202", 1, 2, true],
    ]);
  });
  it("ritmo: 480 h / 3 períodos = 160 h; ⌈2520/160⌉ = 16 → 19º, além do máximo (12)", () =>
    expect(i.pace).toMatchObject({
      value: {
        value: {
          completedPeriods: 3,
          hoursPerPeriod: 160,
          projectedRemainingPeriods: 16,
          projectedFinalPeriod: 19,
          status: "beyond_max",
        },
      },
    }));
  it("invariantes", () =>
    checkInvariants(
      i,
      history.disciplines.filter(
        (d) =>
          d.term.status !== "found" &&
          ["approved", "failed_grade", "failed_attendance", "failed_both"].includes(d.status),
      ).length,
    ));
  it("analyzeHistory: resultado completo com data", () => {
    const r = analyzeHistory(history, new Date("2026-03-01T12:00:00Z"));
    expect(r.generatedAt).toBe("2026-03-01T12:00:00.000Z");
    expect(r.indicators.counts.attempts).toBe(9);
  });
});

describe("layout alternativo — sem CRA, sem CH: tudo que não dá para calcular fica indisponível", async () => {
  const { i } = await indicatorsOf("sigaa-layout-alternativo.pdf");
  it("CRA não pode ser estimado sem carga horária (regra pondera por CH) → indisponível, com o motivo certo", () =>
    expect(i.cra).toMatchObject({ status: "missing", reason: expect.stringContaining("carga horária") }));
  it("médias: simples disponível; ponderada indisponível", () => {
    expect(value(i.averageGrade)).toBe(5.13); // (6,5 + 2 + 8 + 4) / 4
    expect(i.weightedAverage.status).toBe("missing");
  });
  it("progresso e ritmo indisponíveis (sem CH exigida/período atual)", () => {
    expect(i.courseProgress.status).toBe("missing");
    expect(i.pace.status).toBe("missing");
  });
});

describe.skipIf(!fs.existsSync(PRIVATE_REAL_HISTORY))("histórico real (privado) — propriedades", async () => {
  const { history, i } = await indicatorsOf(PRIVATE_REAL_HISTORY);
  it("usa o CRA oficial e a regra impressa no documento", () => {
    expect(i.cra.status === "found" && i.cra.value.provenance).toBe("official");
    expect(history.officialIndices.craRule.status === "found" && history.officialIndices.craRule.value.source).toBe(
      "document",
    );
  });
  it("recálculo pela regra impressa fica próximo, mas NÃO igual ao oficial (evidência documentada)", () => {
    expect(i.craConsistency.status).toBe("found");
    const diff = i.craConsistency.status === "found" ? Math.abs(i.craConsistency.value.difference) : NaN;
    expect(diff).toBeGreaterThan(0);
    expect(diff).toBeLessThan(0.5);
  });
  it("progresso pelos totais oficiais e ritmo estimado", () => {
    expect(i.courseProgress.status).toBe("found");
    expect(i.pace.status === "found" && i.pace.value.provenance).toBe("estimated");
    expect(i.trend.status).toBe("found");
  });
  it("invariantes", () => checkInvariants(i, 0));
});

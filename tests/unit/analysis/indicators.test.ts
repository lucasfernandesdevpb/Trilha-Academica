import { describe, expect, it } from "vitest";
import {
  ANALYSIS_PARAMS,
  bestAndWorst,
  countStatuses,
  courseProgress,
  difficulties,
  estimatePace,
  gradedAttempts,
  gradeTrend,
  mean,
  performanceByTerm,
  GENERIC_CRA_RULE,
  significantDrops,
  slope,
  weightedMean,
  workloadMetrics,
} from "@/core/analysis";
import { found, missing, type TermPerformance } from "@/core/domain";
import { disc, makeHistory } from "../../helpers/history";

describe("contagens", () => {
  it("cada situação no seu grupo; tentativas = aprovadas + reprovadas", () => {
    const c = countStatuses([
      disc("approved"),
      disc("approved"),
      disc("failed_grade"),
      disc("failed_attendance"),
      disc("failed_both"),
      disc("in_progress"),
      disc("pending"),
      disc("locked"),
      disc("exempted"),
      disc("other"),
    ]);
    expect(c).toEqual({
      attempts: 5,
      approved: 2,
      failed: 3,
      failedByGrade: 1,
      failedByAttendance: 2, // por falta + por nota e falta
      inProgress: 1,
      pending: 1,
      locked: 1,
      exempted: 1,
      other: 1,
      completedComponents: 3, // 2 aprovadas + 1 dispensada (códigos distintos)
    });
  });
});

describe("componentes concluídos", () => {
  it("conta códigos distintos: reprovar e depois aprovar a mesma disciplina vale 1; sem código não conta", () => {
    const sem = { ...disc("approved"), code: missing<string>() };
    const c = countStatuses([
      disc("failed_grade", { code: "A1" }),
      disc("approved", { code: "A1" }),
      disc("approved", { code: "A1" }),
      disc("exempted", { code: "B2" }),
      disc("in_progress", { code: "C3" }),
      sem,
    ]);
    expect(c.completedComponents).toBe(2);
  });
});

describe("médias", () => {
  it("mean / weightedMean (ignora itens sem peso)", () => {
    expect(mean([])).toBeNull();
    expect(mean([6, 7, 8])).toBe(7);
    expect(
      weightedMean([
        { value: 10, weight: 30 },
        { value: 4, weight: 90 },
        { value: 0, weight: null },
      ]),
    ).toBe(5.5);
    expect(weightedMean([{ value: 1, weight: null }])).toBeNull();
  });
  it("gradedAttempts: só resultado final com nota", () => {
    const g = gradedAttempts([
      disc("approved", { grade: 8 }),
      disc("approved"),
      disc("locked", { grade: 1 }),
      disc("failed_attendance", { grade: 2 }),
    ]);
    expect(g.map((x) => x.grade)).toEqual([8, 2]);
  });
});

describe("carga horária e progresso", () => {
  it("prioriza totais oficiais", () => {
    const w = workloadMetrics(
      makeHistory([disc("approved", { hours: 60 })], { required: 3000, completed: 2400, pending: 600 }),
    );
    expect(w.completed).toMatchObject({ value: { value: 2400, provenance: "official" } });
    expect(courseProgress(w)).toMatchObject({ value: { value: 0.8 } });
  });
  it("sem integralizada oficial: calcula pelas disciplinas (sem equivalentes); pendente = exigida − integralizada", () => {
    const w = workloadMetrics(
      makeHistory(
        [
          disc("approved", { hours: 60 }),
          disc("exempted", { hours: 30 }),
          disc("approved", { hours: 60, nature: "equivalent" }),
          disc("failed_grade", { hours: 60 }),
        ],
        {
          required: 200,
        },
      ),
    );
    expect(w.completed).toMatchObject({ value: { value: 90, provenance: "calculated" } });
    expect(w.pending).toMatchObject({ value: { value: 110, provenance: "calculated" } });
  });
  it("sem exigida: pendente e progresso indisponíveis (não supõe o tamanho do curso)", () => {
    const w = workloadMetrics(makeHistory([disc("approved", { hours: 60 })]));
    expect(w.required.status).toBe("missing");
    expect(w.pending.status).toBe("missing");
    expect(courseProgress(w).status).toBe("missing");
  });
  it("progresso limitado a 100%", () =>
    expect(
      courseProgress(workloadMetrics(makeHistory([], { required: 100, completed: 130, pending: 0 }))),
    ).toMatchObject({ value: { value: 1 } }));
});

describe("por período", () => {
  const ds = [
    disc("approved", { grade: 8, hours: 60, term: "2022.2" }),
    disc("failed_grade", { grade: 2, hours: 30, term: "2022.2" }),
    disc("approved", { grade: 6, hours: 60, term: "2022.1" }),
    disc("locked", { hours: 60, term: "2022.1" }),
    disc("approved", { grade: 9, hours: 60, term: "2023.1" }),
    disc("in_progress", { hours: 60, term: "2023.2" }),
  ];
  const byTerm = performanceByTerm(ds, GENERIC_CRA_RULE);

  it("ordem cronológica (2022.2 antes de 2023.1, mesmo fora de ordem no documento)", () =>
    expect(byTerm.map((t) => t.term)).toEqual(["2022.1", "2022.2", "2023.1", "2023.2"]));
  it("valores do período (conta à mão)", () => {
    // 2022.2: simples (8+2)/2 = 5; ponderada (480+60)/90 = 6
    expect(byTerm[1]).toMatchObject({
      averageGrade: { value: 5 },
      weightedAverage: { value: 6 },
      attempts: 2,
      approved: 1,
      failed: 1,
      approvedWorkloadHours: 60,
    });
    expect(byTerm[0]).toMatchObject({ locked: 1, approved: 1 });
  });
  it("CRA acumulado estimado: (360 + 540 + 540) / 210 = 6,86 até 2023.1", () => {
    expect(byTerm[0]!.cumulativeCraEstimate).toMatchObject({ value: 6 });
    expect(byTerm[1]!.cumulativeCraEstimate).toMatchObject({ value: 6 }); // (360+480+60)/150 = 6
    expect(byTerm[2]!.cumulativeCraEstimate).toMatchObject({ value: 6.86 });
  });
  it("período só em andamento: sem médias, mas acumulado mantido", () =>
    expect(byTerm[3]).toMatchObject({
      averageGrade: { status: "missing" },
      inProgress: 1,
      cumulativeCraEstimate: { value: 6.86 },
    }));
});

describe("tendência e quedas", () => {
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

  it("slope por mínimos quadrados", () => {
    expect(slope([6, 7, 8])).toBe(1);
    expect(slope([5, 5, 5, 5])).toBe(0);
    expect(slope([8, 6, 7])).toBeCloseTo(-0.5, 6);
  });
  it("direção conforme a faixa de estabilidade", () => {
    const band = ANALYSIS_PARAMS.stableSlopeBand;
    expect(gradeTrend(terms([6, 7, 8]))).toMatchObject({
      value: { direction: "up", slopePerTerm: 1, termsConsidered: 3 },
    });
    expect(gradeTrend(terms([8, 7, 6]))).toMatchObject({ value: { direction: "down" } });
    expect(gradeTrend(terms([7, 7 + band / 2, 7 + band]))).toMatchObject({ value: { direction: "stable" } });
  });
  it("menos períodos que o mínimo → indisponível", () => expect(gradeTrend(terms([6, 8])).status).toBe("missing"));
  it("quedas: limiar inclusivo", () => {
    const t = ANALYSIS_PARAMS.significantDrop;
    expect(significantDrops(terms([8, 8 - t, 8 - t - (t - 0.01)]))).toEqual([
      { from: "2020.1", to: "2021.1", drop: t },
    ]);
  });
});

describe("destaques e dificuldades", () => {
  it("maiores e menores notas sem sobreposição; empate → período mais antigo", () => {
    const ds = [
      disc("approved", { grade: 9, term: "2022.2", code: "B" }),
      disc("approved", { grade: 9, term: "2022.1", code: "A" }),
      disc("approved", { grade: 7, term: "2022.1", code: "C" }),
      disc("failed_grade", { grade: 3, term: "2022.1", code: "D" }),
      disc("approved", { grade: 5, term: "2022.1", code: "E" }),
      disc("locked", { term: "2022.1", code: "F" }),
    ];
    const { best, worst } = bestAndWorst(ds);
    expect(best.map((b) => b.code)).toEqual(["A", "B", "C"]);
    expect(worst.map((w) => w.code)).toEqual(["D", "E"]);
  });
  it("dificuldades: agrupa por código, mais reprovações primeiro, não superadas antes", () => {
    const ds = [
      disc("failed_grade", { code: "CALC", term: "2021.1" }),
      disc("failed_attendance", { code: "CALC", term: "2021.2" }),
      disc("approved", { code: "CALC", term: "2022.1" }),
      disc("failed_grade", { code: "FIS", term: "2021.1" }),
      disc("in_progress", { code: "FIS", term: "2022.1" }),
      disc("failed_grade", { code: "ALG", term: "2021.1" }),
      disc("approved", { code: "ALG", term: "2021.2" }),
      disc("approved", { code: "OK", term: "2021.1" }),
    ];
    expect(difficulties(ds).map((d) => [d.code, d.failures, d.attempts, d.approvedLater, d.inProgress])).toEqual([
      ["CALC", 2, 3, true, false],
      ["FIS", 1, 1, false, true],
      ["ALG", 1, 2, true, false],
    ]);
  });
});

describe("ritmo (estimativa)", () => {
  const h = (
    period: { current: number; min?: number; max?: number },
    completed: number,
    pending: number,
    inProgress = true,
  ) =>
    makeHistory(inProgress ? [disc("in_progress")] : [disc("approved")], {
      required: completed + pending,
      completed,
      pending,
      period,
    });
  const pace = (history: ReturnType<typeof h>) => estimatePace(history, workloadMetrics(history));

  it("conta à mão: 2600 h em 9 períodos = 289 h; ⌈700/288,9⌉ = 3 → 12º (entre mín. 8 e máx. 12)", () =>
    expect(pace(h({ current: 10, min: 8, max: 12 }, 2600, 700))).toMatchObject({
      value: {
        value: {
          completedPeriods: 9,
          hoursPerPeriod: 289,
          projectedRemainingPeriods: 3,
          projectedFinalPeriod: 12,
          status: "within_max",
        },
        provenance: "estimated",
      },
    }));
  it("dentro do mínimo", () =>
    expect(pace(h({ current: 4, min: 8, max: 12 }, 1200, 1800))).toMatchObject({
      value: { value: { projectedFinalPeriod: 8, status: "within_regular" } },
    }));
  it("além do máximo", () =>
    expect(pace(h({ current: 4, min: 8, max: 12 }, 480, 2520))).toMatchObject({
      value: { value: { projectedFinalPeriod: 19, status: "beyond_max" } },
    }));
  it("sem disciplinas em andamento, o período atual conta como concluído", () =>
    expect(pace(h({ current: 4 }, 1200, 0, false))).toMatchObject({
      value: { value: { completedPeriods: 4, projectedRemainingPeriods: 0, status: "unknown" } },
    }));
  it("indisponível sem período atual ou sem carga horária", () => {
    expect(
      estimatePace(
        makeHistory([], { completed: 100, pending: 100 }),
        workloadMetrics(makeHistory([], { completed: 100, pending: 100 })),
      ).status,
    ).toBe("missing");
    expect(pace(h({ current: 1 }, 0, 3000)).status).toBe("missing");
  });
});

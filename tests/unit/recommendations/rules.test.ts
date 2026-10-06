// @vitest-environment node
import { describe, expect, it } from "vitest";
import { analyzeHistory, computeIndicators } from "@/core/analysis";
import type { AcademicHistory, Recommendation } from "@/core/domain";
import { parseHistory } from "@/core/parsing";
import { recognizeHistory } from "@/core/recognition";
import {
  attendanceFailures,
  manyLocks,
  noFailures,
  pace,
  recentVersusCra,
  recommend,
  retakeInProgress,
  significantDrops,
  strengths,
  trendDown,
  trendUp,
  unresolvedFailures,
  type Rule,
} from "@/core/recommendations";
import { extractFixture } from "../../helpers/pdf";
import { disc, makeHistory } from "../../helpers/history";

const run = (rule: Rule, history: AcademicHistory) => rule({ history, indicators: computeIndicators(history) });
const g = (grade: number, term: string, opts: { code?: string; name?: string } = {}) =>
  disc("approved", { grade, hours: 60, term, ...opts });

describe("reprovações", () => {
  const failed = (code: string, term: string) =>
    disc("failed_grade", { grade: 3, hours: 60, term, code, name: `DISC ${code}` });

  it("não resolvida → atenção alta, com evidência por disciplina", () => {
    const r = run(
      unresolvedFailures,
      makeHistory([failed("A1", "2021.1"), failed("A1", "2021.2"), g(8, "2021.1", { code: "B2" })]),
    )!;
    expect(r).toMatchObject({
      id: "unresolved-failures",
      kind: "attention",
      priority: "high",
      title: "Uma reprovação ainda não resolvida",
    });
    expect(r.evidence).toEqual(["DISC A1 (A1): 2 reprovações em 2 tentativas, ainda sem aprovação."]);
    expect(r.message).toContain("mais de uma reprovação");
  });

  it("resolvida por aprovação, dispensa ou EQUIVALÊNCIA não dispara", () => {
    expect(run(unresolvedFailures, makeHistory([failed("A1", "2021.1"), g(7, "2021.2", { code: "A1" })]))).toBeNull();
    expect(run(unresolvedFailures, makeHistory([failed("A1", "2021.1"), disc("exempted", { code: "A1" })]))).toBeNull();
    const viaEquivalence = {
      ...makeHistory([failed("A1", "2021.1")]),
      equivalences: [{ fulfilledCode: "A1", fulfilledName: "X", viaCode: "Z9", viaName: "Y" }],
    };
    expect(run(unresolvedFailures, viaEquivalence)).toBeNull();
  });

  it("cursando de novo → recomendação própria (média), e não a de não resolvida", () => {
    const h = makeHistory([
      failed("A1", "2021.1"),
      disc("in_progress", { code: "A1", name: "DISC A1", term: "2022.1" }),
    ]);
    expect(run(unresolvedFailures, h)).toBeNull();
    expect(run(retakeInProgress, h)).toMatchObject({
      priority: "medium",
      evidence: ["DISC A1 (A1): 1 reprovação anterior; matriculada agora."],
    });
  });

  it("por frequência: alta se pendente; média e 'cumprida depois' se resolvida", () => {
    const open = run(
      attendanceFailures,
      makeHistory([disc("failed_attendance", { code: "F1", name: "FÍSICA", term: "2021.1" })]),
    )!;
    expect(open.priority).toBe("high");
    expect(open.evidence).toEqual(["FÍSICA (F1) em 2021.1: reprovada por frequência."]);
    const done = run(
      attendanceFailures,
      makeHistory([
        disc("failed_both", { code: "F1", name: "FÍSICA", term: "2021.1" }),
        g(7, "2021.2", { code: "F1" }),
      ]),
    )!;
    expect(done.priority).toBe("medium");
    expect(done.evidence[0]).toBe("FÍSICA (F1) em 2021.1: reprovada por nota e frequência; cumprida depois.");
    expect(done.message).toContain("essa disciplina já foi cumprida depois");
    expect(run(attendanceFailures, makeHistory([failed("A1", "2021.1")]))).toBeNull();
  });
});

describe("evolução", () => {
  const terms = (grades: number[]) => makeHistory(grades.map((x, i) => g(x, `202${i}.1`)));

  it("queda → alta; alta → ponto forte; estável → nenhuma das duas", () => {
    expect(run(trendDown, terms([9, 7, 5]))).toMatchObject({
      priority: "high",
      evidence: [
        "Variação média de −2,00 ponto por período, em 3 períodos com notas.",
        "Média 9,00 no primeiro período e 5,00 no último.",
      ],
    });
    expect(run(trendUp, terms([9, 7, 5]))).toBeNull();
    expect(run(trendUp, terms([5, 7, 9]))).toMatchObject({ kind: "strength" });
    expect(run(trendDown, terms([7, 7.1, 7]))).toBeNull();
    expect(run(trendUp, terms([7, 7.1, 7]))).toBeNull();
  });

  it("quedas acentuadas listadas uma a uma", () => {
    expect(run(significantDrops, terms([9, 7, 8, 6]))?.evidence).toEqual([
      "De 2020.1 para 2021.1: queda de 2,0 pontos na média do período.",
      "De 2022.1 para 2023.1: queda de 2,0 pontos na média do período.",
    ]);
    expect(run(significantDrops, terms([7, 6, 7]))).toBeNull();
  });

  it("média recente × CRA: acima/abaixo a partir de 0,5; perto não dispara", () => {
    const h = (cra: number) => makeHistory([g(6, "2021.1"), g(7, "2021.2"), g(8, "2022.1")], { cra });
    expect(run(recentVersusCra, h(7))).toMatchObject({
      id: "recent-above-cra",
      kind: "strength",
      evidence: ["CRA oficial: 7,00.", "Média do último período com notas: 8,00 (+1,00)."],
    });
    expect(run(recentVersusCra, h(9))).toMatchObject({ id: "recent-below-cra", priority: "medium" });
    expect(run(recentVersusCra, h(7.6))).toBeNull();
  });
});

describe("ritmo (estimativa)", () => {
  const h = (completed: number, pending: number, period = { current: 4, min: 8, max: 12 }) =>
    makeHistory([g(7, "2021.1")], { required: completed + pending, completed, pending, period });

  it("além do máximo → alta, com as horas por período necessárias (2.100 h ÷ 8 períodos = 263 h)", () => {
    const r = run(pace, h(900, 2100))!;
    expect(r).toMatchObject({ id: "pace-beyond-max", kind: "organization", priority: "high" });
    expect(r.message).toContain("cerca de 263 h por período");
    expect(r.evidence).toContain(
      "Estimativa: não considera pré-requisitos, oferta de turmas nem regras de estágio/TCC.",
    );
  });

  it("dentro do máximo → média, com o necessário para o mínimo (1.800 h ÷ 4 = 450 h)", () => {
    expect(run(pace, h(1200, 1800))).toMatchObject({
      id: "pace-within-max",
      priority: "medium",
      message: expect.stringContaining("cerca de 450 h por período"),
    });
  });

  it("já depois do mínimo, dentro do máximo → reta final (baixa), com o mínimo por período (420 h ÷ 3 = 140 h)", () => {
    const r = run(pace, h(2580, 420, { current: 9, min: 8, max: 12 }))!;
    expect(r).toMatchObject({ id: "pace-final-stretch", priority: "low" });
    expect(r.message).toContain("ao menos cerca de 140 h por período");
  });

  it("no prazo → ponto forte; integralizada → aviso de outros requisitos; sem prazos → nada", () => {
    expect(run(pace, h(1500, 1500))).toMatchObject({ id: "pace-regular", kind: "strength" });
    expect(run(pace, h(3000, 0))).toMatchObject({ id: "pace-complete" });
    expect(run(pace, h(300, 2700, { current: 2 } as never))).toBeNull();
    expect(run(pace, makeHistory([g(7, "2021.1")]))).toBeNull();
  });
});

describe("organização e pontos fortes", () => {
  it("trancamentos: dispara a partir de 2", () => {
    expect(run(manyLocks, makeHistory([disc("locked", { term: "2021.1" })]))).toBeNull();
    expect(
      run(
        manyLocks,
        makeHistory([
          disc("locked", { term: "2021.1", code: "L1", name: "A" }),
          disc("locked", { term: "2021.2", code: "L2", name: "B" }),
        ]),
      )?.evidence,
    ).toEqual(["A (L1) em 2021.1: trancada.", "B (L2) em 2021.2: trancada."]);
  });

  it("pontos fortes: só notas ≥ 8", () => {
    expect(run(strengths, makeHistory([g(7.9, "2021.1")]))).toBeNull();
    expect(run(strengths, makeHistory([g(9.5, "2021.1", { code: "S1", name: "REDES" })]))?.evidence).toEqual([
      "REDES (S1): nota 9,5 em 2021.1.",
    ]);
  });

  it("nenhuma reprovação: exige ao menos 3 resultados finais", () => {
    expect(run(noFailures, makeHistory([g(7, "2021.1"), g(8, "2021.2")]))).toBeNull();
    expect(run(noFailures, makeHistory([g(7, "2021.1"), g(8, "2021.2"), g(9, "2022.1")]))?.message).toBe(
      "Todas as 3 disciplinas com resultado final foram aprovadas. Continue assim.",
    );
  });
});

describe("recommend()", () => {
  it("ordena por prioridade e depois por tipo; descarta recomendação sem evidência", () => {
    const fake =
      (id: string, kind: Recommendation["kind"], priority: Recommendation["priority"], evidence = ["x"]): Rule =>
      () => ({ id, kind, priority, title: id, message: id, evidence });
    const out = recommend(makeHistory([]), computeIndicators(makeHistory([])), [
      fake("low-strength", "strength", "low"),
      fake("high-org", "organization", "high"),
      fake("high-att", "attention", "high"),
      fake("empty", "attention", "high", []),
      fake("med-evo", "evolution", "medium"),
    ]);
    expect(out.map((r) => r.id)).toEqual(["high-att", "high-org", "med-evo", "low-strength"]);
  });

  it("histórico vazio: nenhuma recomendação (nada é presumido)", () => {
    expect(analyzeHistory(makeHistory([])).recommendations).toEqual([]);
  });
});

describe("histórico sintético (PDF) — resultado completo", async () => {
  const doc = await extractFixture("sigaa-sintetico.pdf");
  const r = analyzeHistory(parseHistory(doc, recognizeHistory(doc)));

  it("nota 6,4 (Regular): 0,35×7,5 + 0,2×7,8 + 0,2×0 + 0,15×10 + 0,1×7,6 = 6,445", () => {
    expect(r.score.overall).toEqual({ status: "found", value: { value: 6.4, band: "fair", coverage: 1 } });
    expect(r.score.categories.map((c) => (c.score.status === "found" ? c.score.value : null))).toEqual([
      7.5, 7.8, 0, 10, 7.6,
    ]);
  });

  it("recomendações e ordem", () => {
    expect(r.recommendations.map((x) => `${x.priority}:${x.id}`)).toEqual([
      "high:pace-beyond-max",
      "medium:attendance-failures", // ÁLGEBRA LINEAR foi aprovada depois
      "low:recent-above-cra",
      "low:trend-up",
      "low:strengths",
    ]);
    // 2.520 h ÷ (12 − 3) períodos = 280 h
    expect(r.recommendations[0]!.message).toContain("cerca de 280 h por período");
    // CÁLCULO I foi reprovada e depois aprovada: nada de "não resolvida".
    expect(r.recommendations.some((x) => x.id === "unresolved-failures")).toBe(false);
  });

  it("toda recomendação tem evidência e textos sem marcadores perdidos", () => {
    for (const x of r.recommendations) {
      expect(x.evidence.length).toBeGreaterThan(0);
      expect(`${x.title} ${x.message} ${x.evidence.join(" ")}`).not.toMatch(/undefined|NaN|null|\[object/);
    }
  });
});

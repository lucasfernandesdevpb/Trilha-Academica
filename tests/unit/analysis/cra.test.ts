import { describe, expect, it } from "vitest";
import { craConsistency, estimateCra, GENERIC_CRA_RULE, resolveCra } from "@/core/analysis";
import type { CraRule } from "@/core/domain";
import { parseCraRule } from "@/core/parsing";
import { docFrom } from "../../helpers/documents";
import { disc, makeHistory } from "../../helpers/history";

// (8×60 + 4×90 + 10×30) / (60 + 90 + 30) = 1140 / 180 = 6,3333…
const BASIC = () => [
  disc("approved", { grade: 8, hours: 60 }),
  disc("failed_grade", { grade: 4, hours: 90 }),
  disc("approved", { grade: 10, hours: 30 }),
  disc("exempted", { hours: 60 }), // sem nota: não entra
  disc("locked", { hours: 60 }),
  disc("in_progress", { hours: 60 }),
];

describe("estimateCra", () => {
  it("média ponderada pela CH nas situações da regra (conta feita à mão)", () =>
    expect(estimateCra(BASIC(), GENERIC_CRA_RULE)).toBeCloseTo(6.3333, 4));
  it("respeita as situações da regra (só aprovadas: (480+300)/90 = 8,6667)", () =>
    expect(estimateCra(BASIC(), { ...GENERIC_CRA_RULE, statuses: ["approved"] })).toBeCloseTo(8.6667, 4));
  it("peso por créditos quando a regra pede", () => {
    const rule: CraRule = { ...GENERIC_CRA_RULE, weight: "credits" };
    // (8×4 + 6×2) / 6 = 44/6 = 7,3333; a sem créditos é ignorada
    const ds = [
      disc("approved", { grade: 8, credits: 4 }),
      disc("approved", { grade: 6, credits: 2 }),
      disc("approved", { grade: 1, hours: 60 }),
    ];
    expect(estimateCra(ds, rule)).toBeCloseTo(7.3333, 4);
  });
  it("sem notas → null", () => expect(estimateCra([disc("in_progress", { hours: 60 })], GENERIC_CRA_RULE)).toBeNull());
});

describe("resolveCra — oficial sempre tem prioridade", () => {
  it("usa o oficial e não estima", () =>
    expect(resolveCra(makeHistory(BASIC(), { cra: 7.45 }))).toMatchObject({
      status: "found",
      value: { value: 7.45, provenance: "official" },
    }));
  it("sem oficial: estimativa rotulada, com a regra genérica explícita", () => {
    const r = resolveCra(makeHistory(BASIC()));
    expect(r).toMatchObject({ status: "found", value: { provenance: "estimated", rule: { source: "generic" } } });
    expect(r.status === "found" && r.value.value).toBeCloseTo(6.3333, 4);
  });
  it("sem oficial e com regra do documento: usa a regra do documento", () => {
    const rule: CraRule = { formula: "CRA = x", statuses: ["approved"], weight: "workload", source: "document" };
    const r = resolveCra(makeHistory(BASIC(), { craRule: rule }));
    expect(r.status === "found" && r.value.rule).toBe(rule);
    expect(r.status === "found" && r.value.value).toBeCloseTo(8.6667, 4);
  });
  it("sem oficial e sem notas → missing, explicando que faltam notas", () =>
    expect(resolveCra(makeHistory([disc("pending", { hours: 60 })]))).toMatchObject({
      status: "missing",
      reason: expect.stringContaining("notas finais"),
    }));
});

describe("craConsistency", () => {
  it("diferença entre recálculo e oficial", () =>
    expect(craConsistency(makeHistory(BASIC(), { cra: 7.2 }))).toMatchObject({
      status: "found",
      value: { official: 7.2, recalculated: 6.33, difference: -0.87 },
    }));
  it("sem oficial → missing", () => expect(craConsistency(makeHistory(BASIC())).status).toBe("missing"));
});

describe("parseCraRule (regra impressa no histórico)", () => {
  const UFPB = [
    "O CRA é o resultado da soma ponderada das médias multiplicadas por suas carga horárias dividido pela carga horária total de todas as disciplinas.",
    "Para esse cálculo serão consideradas Disciplinas, Módulos e Atividades com estado Aprovado, Dispensado, Reprovado e Falta.",
    "CRA = SUM( Média * CH Individual ) / CH Total",
  ];
  it("lê situações e fórmula do texto da UFPB", () => {
    const r = parseCraRule(docFrom([UFPB]));
    expect(r.status).toBe("found");
    if (r.status !== "found") return;
    expect(new Set(r.value.statuses)).toEqual(
      new Set(["approved", "exempted", "failed_grade", "failed_both", "failed_attendance"]),
    );
    expect(r.value).toMatchObject({
      formula: "CRA = SUM( Média * CH Individual ) / CH Total",
      weight: "workload",
      source: "document",
    });
  });
  it("fórmula com créditos → peso por créditos", () => {
    const r = parseCraRule(docFrom([[UFPB[1]!, "CRA = SUM( Nota * Créditos ) / Total de Créditos"]]));
    expect(r.status === "found" && r.value.weight).toBe("credits");
  });
  it("termo desconhecido na regra → não usa meia regra", () =>
    expect(parseCraRule(docFrom([["Serão consideradas disciplinas com estado Aprovado e Cancelado."]])).status).toBe(
      "missing",
    ));
  it("sem regra no documento → missing", () =>
    expect(parseCraRule(docFrom([["Histórico Escolar"]])).status).toBe("missing"));
});

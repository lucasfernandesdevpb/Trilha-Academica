import { describe, expect, it } from "vitest";
import { missing, type AcademicHistory } from "@/core/domain";
import {
  checkConsistency,
  findLabeledValue,
  parseCompletionDeadline,
  parseEquivalences,
  parseLockedTerms,
  parseOfficialIndices,
  parsePeriodProgress,
  parseWorkload,
  splitCourseLine,
  sumCompletedWorkload,
} from "@/core/parsing";
import { docFrom, docFromCells } from "../../helpers/documents";

describe("findLabeledValue", () => {
  const doc = docFromCells([
    [
      [
        ["Matrícula:", 34, 35],
        ["20200000001", 136],
      ],
      [
        ["Status:", 34, 25],
        ["ATIVO", 136],
        ["Período Letivo Atual:", 324, 74],
        ["4 (Mínimo: 8 , Máximo: 12) de 10", 402],
      ],
      [["Turno: Noturno", 34]],
      [["CRA:", 379, 19]],
      [["7.45", 464, 35]],
      [
        ["Componente Curricular", 153],
        ["Situação", 518],
      ],
    ],
  ]);
  it("valor no fragmento seguinte", () =>
    expect(findLabeledValue(doc, /^matricula$/)).toMatchObject({ value: "20200000001" }));
  it("não pega o próximo rótulo como valor", () =>
    expect(findLabeledValue(doc, /^status$/)).toMatchObject({ value: "ATIVO" }));
  it("rótulo e valor no mesmo fragmento", () =>
    expect(findLabeledValue(doc, /^turno$/)).toMatchObject({ value: "Noturno" }));
  it("valor logo abaixo (CRA em destaque), só com searchBelow e validação", () => {
    expect(findLabeledValue(doc, /^cra$/).status).toBe("missing");
    expect(findLabeledValue(doc, /^cra$/, { searchBelow: 4, validate: (t) => /^\d/.test(t) })).toMatchObject({
      value: "7.45",
    });
  });
  it("ignora cabeçalhos de tabela sem ':'", () => expect(findLabeledValue(doc, /^situacao$/).status).toBe("missing"));
  it("ausente → missing com motivo", () =>
    expect(findLabeledValue(doc, /^curso$/)).toEqual(missing("não encontrado no documento")));
});

describe("splitCourseLine", () => {
  it("formato completo do SIGAA", () =>
    expect(
      splitCourseLine(
        "ENGENHARIA DE EXEMPLO (BACHARELADO) - Campus Litoral/Cidade Exemplo - Matutino e Vespertino - Presencial",
      ),
    ).toMatchObject({
      name: { value: "ENGENHARIA DE EXEMPLO (BACHARELADO)" },
      campus: { value: "Campus Litoral/Cidade Exemplo" },
      shift: { value: "Matutino e Vespertino" },
      modality: { value: "Presencial" },
    }));
  it("sem campus identificável → missing (não chuta)", () => {
    const r = splitCourseLine("DIREITO - Noturno");
    expect(r.name).toMatchObject({ value: "DIREITO" });
    expect(r.shift).toMatchObject({ value: "Noturno" });
    expect(r.campus.status).toBe("missing");
    expect(r.modality.status).toBe("missing");
  });
  it("partes ambíguas demais → campus missing", () =>
    expect(splitCourseLine("CURSO X - Centro A - Polo B - Noturno").campus.status).toBe("missing"));
  it("nome com hífen sem espaços é preservado", () =>
    expect(splitCourseLine("ENGENHARIA ELÉTRICA-ELETRÔNICA - Campus I - Integral").name).toMatchObject({
      value: "ENGENHARIA ELÉTRICA-ELETRÔNICA",
    }));
});

describe("formatos auxiliares", () => {
  it("período atual", () => {
    expect(parsePeriodProgress("10 (Mínimo: 8 , Máximo: 12) de 10")).toEqual({ current: 10, min: 8, max: 12 });
    expect(parsePeriodProgress("3")).toEqual({ current: 3 });
    expect(parsePeriodProgress("sem dado")).toBeNull();
  });
  it("prazo de conclusão", () => {
    expect(parseCompletionDeadline("2025.2 / 2027.2")).toEqual({ expected: "2025.2", max: "2027.2" });
    expect(parseCompletionDeadline("2026.1")).toEqual({ expected: "2026.1" });
    expect(parseCompletionDeadline("indefinido")).toBeNull();
  });
  it("trancamentos", () => {
    expect(parseLockedTerms("0 / 4")).toEqual({ used: 0, max: 4 });
    expect(parseLockedTerms("2")).toEqual({ used: 2 });
    expect(parseLockedTerms("x")).toBeNull();
  });
});

describe("índices oficiais", () => {
  it("CRA abaixo do rótulo e outros índices separados (IRA não é CRA)", () => {
    const doc = docFromCells([
      [
        [["CRA:", 379, 19]],
        [["7.32", 464, 35]],
        [
          ["IRA:", 34, 15],
          ["6,8", 110],
        ],
        [
          ["MC:", 34, 12],
          ["7,10", 110],
        ],
      ],
    ]);
    const r = parseOfficialIndices(doc);
    expect(r.cra).toMatchObject({ status: "found", value: 7.32 });
    expect(r.others).toEqual({ IRA: 6.8, MC: 7.1 });
  });
  it("sem CRA → missing (não calcula aqui)", () =>
    expect(
      parseOfficialIndices(
        docFromCells([
          [
            [
              ["IRA:", 34, 15],
              ["6,8", 110],
            ],
          ],
        ]),
      ).cra.status,
    ).toBe("missing"));
});

describe("totalização de carga horária", () => {
  it("usa o total da última coluna quando é a soma das demais", () => {
    const warnings: string[] = [];
    const doc = docFromCells([
      [
        [
          ["Exigido", 34],
          ["2000", 134],
          ["900", 239],
          ["200", 346],
          ["100", 462],
          ["3200", 535],
        ],
        [
          ["Integralizado", 34],
          ["1500", 134],
          ["600", 239],
          ["200", 346],
          ["50", 462],
          ["2350", 535],
        ],
        [
          ["Pendente", 34],
          ["500", 136],
          ["300", 239],
          ["0", 351],
          ["50", 464],
          ["850", 537],
        ],
      ],
    ]);
    expect(parseWorkload(doc, warnings)).toMatchObject({
      required: { value: 3200 },
      completed: { value: 2350 },
      pending: { value: 850 },
    });
    expect(warnings).toEqual([]);
  });
  it("não aceita total que não fecha com a soma (avisa)", () => {
    const warnings: string[] = [];
    const r = parseWorkload(
      docFromCells([
        [
          [
            ["Exigido", 34],
            ["100", 134],
            ["200", 239],
            ["999", 535],
          ],
        ],
      ]),
      warnings,
    );
    expect(r.required.status).toBe("missing");
    expect(warnings).toHaveLength(1);
  });
  it("formato rotulado: 'Carga Horária Integralizada: 390 h'", () =>
    expect(
      parseWorkload(
        docFromCells([
          [
            [
              ["Carga Horária Integralizada:", 34],
              ["390 h", 160],
            ],
          ],
        ]),
        [],
      ).completed,
    ).toMatchObject({
      value: 390,
    }));
  it("'PENDENTE' como situação de disciplina não é confundido com a linha de totalização", () =>
    expect(
      parseWorkload(
        docFromCells([
          [
            [
              ["EX0401", 45],
              ["TCC", 90],
              ["60", 368],
              ["PENDENTE", 466],
            ],
          ],
        ]),
        [],
      ).pending.status,
    ).toBe("missing"));
});

describe("equivalências", () => {
  it("lê 'Cumpriu (X) A através de B (Y)' preservando acentos", () => {
    expect(
      parseEquivalences(
        docFrom([["Cumpriu (EX0144) ÁLGEBRA LINEAR E GEOMETRIA através de ÁLGEBRA LINEAR (EX0135)", "Outra linha"]]),
      ),
    ).toEqual([
      {
        fulfilledCode: "EX0144",
        fulfilledName: "ÁLGEBRA LINEAR E GEOMETRIA",
        viaName: "ÁLGEBRA LINEAR",
        viaCode: "EX0135",
      },
    ]);
  });
});

describe("validação cruzada", () => {
  const d = (status: string, ch: number, nature = "mandatory") =>
    ({
      status,
      nature,
      workloadHours: { status: "found", value: ch },
      code: { status: "missing" },
      term: { status: "missing" },
    }) as never;
  const history = (completed: number, disciplines: unknown[], required = 100, pending = 100 - completed) =>
    ({
      workload: {
        required: { status: "found", value: required },
        completed: { status: "found", value: completed },
        pending: { status: "found", value: pending },
      },
      disciplines,
    }) as unknown as AcademicHistory;

  it("soma só aprovadas/dispensadas que não são equivalentes/extracurriculares", () =>
    expect(
      sumCompletedWorkload([
        d("approved", 60),
        d("exempted", 30),
        d("failed_grade", 60),
        d("approved", 60, "equivalent"),
      ]),
    ).toBe(90));
  it("sem avisos quando tudo confere", () =>
    expect(checkConsistency(history(90, [d("approved", 60), d("exempted", 30)]), true)).toEqual([]));
  it("avisa quando a soma difere do integralizado (com legenda)", () =>
    expect(checkConsistency(history(120, [d("approved", 60)]), true)[0]).toMatch(/60 h.*120 h/));
  it("sem legenda não compara a soma (não daria para excluir equivalentes)", () =>
    expect(checkConsistency(history(120, [d("approved", 60)]), false)).toEqual([]));
  it("avisa quando exigido ≠ integralizado + pendente", () =>
    expect(checkConsistency(history(60, [d("approved", 60)], 100, 10), true)).toContainEqual(
      expect.stringMatching(/não fecham/),
    ));
});

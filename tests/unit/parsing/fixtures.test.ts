// @vitest-environment node
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { DISCIPLINE_STATUSES } from "@/core/domain";
import { documentText } from "@/core/extraction";
import { parseHistory } from "@/core/parsing";
import { recognizeHistory } from "@/core/recognition";
import { extractFixture, PRIVATE_REAL_HISTORY } from "../../helpers/pdf";
import { SIGAA_NO_TABLE_DOC } from "../../helpers/documents";

async function parse(file: string) {
  const doc = await extractFixture(file);
  return { doc, history: parseHistory(doc, recognizeHistory(doc)) };
}

describe("histórico SIGAA sintético (PDF)", async () => {
  const { history } = await parse("sigaa-sintetico.pdf");

  it("dados do aluno e do curso", () => {
    expect(history.student).toEqual({
      name: expect.objectContaining({ value: "ALUNA FICTÍCIA DE EXEMPLO" }),
      registration: expect.objectContaining({ value: "20210000001" }),
    });
    expect(history.course).toMatchObject({
      name: { value: "CIÊNCIA DA COMPUTAÇÃO (BACHARELADO)" },
      campus: { value: "Campus Exemplo" },
      shift: { value: "Matutino" },
      modality: { value: "Presencial" },
      curriculum: { value: "0000001" },
      entryTerm: { value: "2021.1" },
      entryForm: { value: "SiSU" },
      academicStatus: { value: "ATIVO" },
      periodProgress: { value: { current: 4, min: 8, max: 12 } },
      completionDeadline: { value: { expected: "2025.1", max: "2027.1" } },
      lockedTerms: { value: { used: 1, max: 4 } },
    });
    expect(history.institution).toMatchObject({ value: "UFEX - Universidade Federal de Exemplo" });
    expect(history.issuedAt).toMatchObject({ value: "01/03/2026" });
  });

  it("CRA oficial e totalização", () => {
    expect(history.officialIndices.cra).toMatchObject({ value: 7.45 });
    expect(history.workload).toMatchObject({
      required: { value: 3000 },
      completed: { value: 480 },
      pending: { value: 2520 },
    });
  });

  it("todas as 14 disciplinas, com situações, seções e naturezas pela legenda", () => {
    expect(history.stats).toEqual({ rows: 14, skippedRows: 0, tables: 4 });
    const count = (s: string) => history.disciplines.filter((d) => d.status === s).length;
    expect({
      approved: count("approved"),
      failed_grade: count("failed_grade"),
      failed_attendance: count("failed_attendance"),
      locked: count("locked"),
      exempted: count("exempted"),
      in_progress: count("in_progress"),
      pending: count("pending"),
    }).toEqual({
      approved: 7,
      failed_grade: 1,
      failed_attendance: 1,
      locked: 1,
      exempted: 1,
      in_progress: 1,
      pending: 2,
    });
    expect(new Set(history.disciplines.map((d) => d.section.status === "found" && d.section.value))).toEqual(
      new Set(["PERÍODO 1", "PERÍODO 2", "PERÍODO 3", "PERÍODO 4"]),
    );
    expect(history.disciplines.every((d) => d.nature !== "unknown")).toBe(true);
    expect(history.terms.map((t) => t.id)).toEqual(["2021.1", "2021.2", "2022.1", "2026.1"]);
  });

  it("todos os nomes exatamente como no documento (sem títulos de seção colados)", () => {
    expect(history.disciplines.map((d) => d.name.status === "found" && d.name.value)).toEqual([
      "INTRODUÇÃO À PROGRAMAÇÃO",
      "CÁLCULO I",
      "LÓGICA MATEMÁTICA",
      "INGLÊS INSTRUMENTAL",
      "CÁLCULO I",
      "ESTRUTURA DE DADOS",
      "ÁLGEBRA LINEAR",
      "METODOLOGIA CIENTÍFICA",
      "ÁLGEBRA LINEAR",
      "BANCO DE DADOS",
      "REDES DE COMPUTADORES",
      "TÓPICOS ESPECIAIS EM ENGENHARIA DE SOFTWARE E SISTEMAS",
      "TRABALHO DE CONCLUSÃO DE CURSO",
      "ESTÁGIO SUPERVISIONADO",
    ]);
  });

  it("nome quebrado em duas linhas e nota com vírgula", () => {
    const d = history.disciplines.find((x) => x.code.status === "found" && x.code.value === "EX0303")!;
    expect(d).toMatchObject({
      name: { value: "TÓPICOS ESPECIAIS EM ENGENHARIA DE SOFTWARE E SISTEMAS" },
      grade: { value: 9.5 },
    });
  });

  it("validação cruzada confere (soma das cumpridas = integralizado) — sem avisos", () =>
    expect(history.warnings).toEqual([]));
});

describe("layout alternativo (siglas, IRA, sem legenda)", async () => {
  const { history } = await parse("sigaa-layout-alternativo.pdf");
  it("lê as disciplinas e marca como ausente o que o documento não traz", () => {
    expect(history.stats.rows).toBe(6);
    expect(history.disciplines.map((d) => d.status)).toEqual([
      "approved",
      "failed_attendance",
      "approved",
      "failed_grade",
      "locked",
      "in_progress",
    ]);
    expect(history.disciplines.every((d) => d.workloadHours.status === "missing" && d.nature === "unknown")).toBe(true);
    expect(history.disciplines[0]).toMatchObject({ attendancePercent: { value: 90 }, grade: { value: 6.5 } });
    expect(history.officialIndices.cra.status).toBe("missing"); // só há IRA — não é tratado como CRA
    expect(history.officialIndices.others).toEqual({ IRA: 6.8 });
    expect(history.workload.completed).toMatchObject({ value: 390 });
    expect(history.course.name.status).toBe("missing");
    expect(history.student.name).toMatchObject({ value: "ALUNO FICTÍCIO SEGUNDO" });
  });
});

describe("falhas", () => {
  it("histórico reconhecido sem tabela de disciplinas → HISTORY_PARSE_FAILED", () => {
    const doc = SIGAA_NO_TABLE_DOC; // linhas inteiras, sem colunas: não há tabela legível
    expect(() => parseHistory(doc, recognizeHistory(doc))).toThrowError(
      expect.objectContaining({ code: "HISTORY_PARSE_FAILED" }),
    );
  });
});

/**
 * Histórico REAL (privado, fora do Git). As asserções verificam invariantes e
 * comparam com uma contagem independente — sem dados pessoais no código.
 */
describe.skipIf(!fs.existsSync(PRIVATE_REAL_HISTORY))("histórico real (privado)", async () => {
  const { doc, history } = await parse(PRIVATE_REAL_HISTORY);

  it("lê TODAS as linhas de disciplina (contagem independente por regex no texto)", () => {
    const independent = documentText(doc)
      .split("\n")
      .filter((l) => /^[A-Z]{0,8}\d{5,}\s+\S/.test(l)).length;
    expect(independent).toBeGreaterThan(20);
    expect(history.stats.rows).toBe(independent);
    expect(history.stats.skippedRows).toBe(0);
  });

  it("todos os campos do curso e do aluno foram encontrados", () => {
    for (const [key, field] of Object.entries({ ...history.course, ...history.student })) {
      expect(field.status, key).toBe("found");
    }
    expect(history.officialIndices.cra.status).toBe("found");
    const cra = history.officialIndices.cra.status === "found" ? history.officialIndices.cra.value : -1;
    expect(cra).toBeGreaterThanOrEqual(0);
    expect(cra).toBeLessThanOrEqual(10);
  });

  it("cada disciplina tem código, nome, CH e situação reconhecida; aprovadas têm nota e período", () => {
    for (const d of history.disciplines) {
      expect(d.code.status).toBe("found");
      expect(d.name.status).toBe("found");
      expect(d.workloadHours.status).toBe("found");
      expect(d.status).not.toBe("other");
      expect(d.nature).not.toBe("unknown");
      if (d.status === "approved") {
        expect(d.grade.status).toBe("found");
        expect(d.term.status).toBe("found");
      }
    }
    expect(DISCIPLINE_STATUSES.reduce((n, s) => n + history.disciplines.filter((d) => d.status === s).length, 0)).toBe(
      history.stats.rows,
    );
  });

  it("totalização fecha e a soma das cumpridas bate com o integralizado (zero avisos)", () => {
    expect(history.workload.required.status).toBe("found");
    expect(history.warnings).toEqual([]);
  });

  it("nenhum nome contém título de seção ou de bloco do documento (regressão)", () => {
    const titles = new Set(history.disciplines.flatMap((d) => (d.section.status === "found" ? [d.section.value] : [])));
    for (const extra of ["TOTALIZAÇÃO", "LEGENDAS", "Equivalências"]) titles.add(extra);
    for (const d of history.disciplines) {
      const name = d.name.status === "found" ? d.name.value : "";
      for (const t of titles) expect(name.endsWith(` ${t}`), `nome terminando em "${t}"`).toBe(false);
    }
  });

  it("nomes das equivalências batem com os nomes lidos na tabela", () => {
    const names = new Set(history.disciplines.map((d) => (d.name.status === "found" ? d.name.value : "")));
    for (const e of history.equivalences) {
      expect(names.has(e.fulfilledName)).toBe(true);
      expect(names.has(e.viaName)).toBe(true);
    }
  });

  it("equivalências citam códigos que existem na tabela", () => {
    const codes = new Set(history.disciplines.map((d) => (d.code.status === "found" ? d.code.value : "")));
    for (const e of history.equivalences) {
      expect(codes.has(e.fulfilledCode)).toBe(true);
      expect(codes.has(e.viaCode)).toBe(true);
    }
  });
});

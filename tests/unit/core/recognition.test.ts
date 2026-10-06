// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isFound } from "@/core/domain";
import { checkCompleteness, computeConfidence, recognizeHistory } from "@/core/recognition";
import { docFrom } from "../../helpers/documents";
import { extractFixture } from "../../helpers/pdf";

const codeOf = (fn: () => unknown) => {
  try {
    fn();
    return undefined;
  } catch (e) {
    return (e as { code?: string }).code;
  }
};

const ACADEMIC_BODY = [
  "Histórico Escolar",
  "Matrícula: 123",
  "Componente Curricular CH Tipo Ano/Sem Turma Nota Situação",
  "X1 DISCIPLINA A 60 OB 2020.1 01 8.0 APROVADO",
  "X2 DISCIPLINA B 60 OB 2020.2 01 3.0 REPROVADO",
  "X3 DISCIPLINA C 60 OB 2021.1 01 7.0 APROVADO",
  "CRA: 7.0",
];

describe("reconhecimento — fixtures em PDF", () => {
  it("reconhece o histórico SIGAA sintético completo", async () => {
    const r = recognizeHistory(await extractFixture("sigaa-sintetico.pdf"));
    expect(r.format).toBe("sigaa");
    expect(r.confidence).toBeGreaterThanOrEqual(0.9);
    expect(r.matchedSignals).toEqual(expect.arrayContaining(["sigaa_mention", "status_words", "grade_table_header"]));
    expect(r.institution).toMatchObject({ status: "found", value: "UFEX - Universidade Federal de Exemplo" });
    expect(r.issuedAt).toMatchObject({ status: "found", value: "01/03/2026" });
    expect(r.completeness).toEqual({ declaredTotal: { status: "found", value: 3 }, missingPages: [] });
  });

  it("reconhece layout alternativo (siglas APR/REPF/TRANC, rodapé sem 'Página X de Y')", async () => {
    const r = recognizeHistory(await extractFixture("sigaa-layout-alternativo.pdf"));
    expect(r.format).toBe("sigaa");
    expect(isFound(r.completeness.declaredTotal)).toBe(false); // não há como checar páginas: não bloqueia
    expect(r.institution).toMatchObject({ status: "found", value: "UNIVERSIDADE ESTADUAL DE EXEMPLO" });
    expect(r.confidence).toBeGreaterThanOrEqual(0.75); // histórico legítimo → confiança "Alta"
  });

  it.each([
    ["sigaa-incompleto.pdf", "HISTORY_INCOMPLETE"],
    ["outro-sistema.pdf", "HISTORY_OTHER_SYSTEM"],
    ["documento-comum.pdf", "HISTORY_UNRECOGNIZED"],
  ])("%s → %s", async (file, code) => {
    const doc = await extractFixture(file);
    expect(codeOf(() => recognizeHistory(doc))).toBe(code);
  });
});

describe("reconhecimento — regras", () => {
  it("histórico acadêmico com 'sigaa' no rodapé é SIGAA", () => {
    const doc = docFrom([
      [...ACADEMIC_BODY, "Verificar autenticidade em https://sigaa.x.br. Código de verificação: 1"],
    ]);
    expect(recognizeHistory(doc).format).toBe("sigaa");
  });

  it("metadado do relatório 'HistoricoDiscente' basta como sinal de SIGAA", () => {
    const doc = docFrom([ACADEMIC_BODY], "JasperReports (HistoricoDiscenteXGraduacao)");
    expect(recognizeHistory(doc).matchedSignals).toContain("sigaa_report_metadata");
  });

  it("sem marca do SIGAA → HISTORY_OTHER_SYSTEM", () => {
    expect(codeOf(() => recognizeHistory(docFrom([ACADEMIC_BODY])))).toBe("HISTORY_OTHER_SYSTEM");
  });

  it("menção ao SIGAA sem conteúdo acadêmico → HISTORY_UNRECOGNIZED", () => {
    const doc = docFrom([["Manual do SIGAA", "Como acessar o sistema", "Histórico Escolar é um menu do sistema"]]);
    expect(codeOf(() => recognizeHistory(doc))).toBe("HISTORY_UNRECOGNIZED");
  });

  it("exige evidência de disciplinas cursadas (situações), não só palavras-chave", () => {
    const doc = docFrom([
      ["Histórico Escolar", "Componente Curricular CH Situação Nota", "Matrícula: 1", "CRA", "SIGAA"],
    ]);
    expect(codeOf(() => recognizeHistory(doc))).toBe("HISTORY_UNRECOGNIZED");
  });

  it("não depende de acentos nem de caixa", () => {
    const doc = docFrom([
      ACADEMIC_BODY.map((l) =>
        l
          .normalize("NFD")
          .replace(/\p{Diacritic}/gu, "")
          .toLowerCase(),
      ).concat("sigaa"),
    ]);
    expect(recognizeHistory(doc).format).toBe("sigaa");
  });
});

describe("computeConfidence", () => {
  it("100% quando todos os sinais estão presentes, mesmo com evidências SIGAA redundantes", () => {
    expect(computeConfidence(11, 7)).toBe(1);
  });
  it("menção ao SIGAA sem metadado não penaliza a identidade", () => {
    expect(computeConfidence(11, 3)).toBeCloseTo(14 / 15, 2);
  });
  it("cresce com os sinais acadêmicos", () => expect(computeConfidence(6, 3)).toBeLessThan(computeConfidence(9, 3)));
});

describe("checkCompleteness", () => {
  it("detecta página faltando no meio", () => {
    const doc = docFrom([["Página 1 de 3"], ["Página 3 de 3"]]);
    expect(checkCompleteness(doc).missingPages).toEqual([2]);
  });
  it("detecta arquivo com menos páginas mesmo sem marcador em uma delas", () => {
    const doc = docFrom([["Página 1 de 2"]]);
    expect(checkCompleteness(doc).missingPages).toEqual([2]);
  });
  it("completo quando todas as páginas estão presentes", () => {
    const doc = docFrom([["Pagina 1 de 2"], ["PÁGINA 2 DE 2"]]);
    expect(checkCompleteness(doc)).toEqual({ declaredTotal: { status: "found", value: 2 }, missingPages: [] });
  });
  it("sem marcadores: total desconhecido e nada bloqueado", () => {
    expect(checkCompleteness(docFrom([["texto"]]))).toMatchObject({
      declaredTotal: { status: "missing" },
      missingPages: [],
    });
  });
});

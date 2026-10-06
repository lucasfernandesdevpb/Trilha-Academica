import { describe, expect, it } from "vitest";
import {
  isPlaceholder,
  natureFromDescription,
  normalizeStatus,
  numberField,
  parseLocaleNumber,
  parseNatureLegend,
  termField,
  textField,
} from "@/core/parsing";
import { docFrom } from "../../helpers/documents";

describe("parseLocaleNumber", () => {
  it.each([
    ["60", 60],
    ["8.2", 8.2],
    ["10.0", 10],
    ["6,5", 6.5],
    ["6.81", 6.81],
    ["1.860", 1860],
    ["1.860,5", 1860.5],
    ["90,0%", 90],
    ["390 h", 390],
    ["100.0", 100],
    [" 7 ", 7],
  ])("%s → %d", (t, n) => expect(parseLocaleNumber(t)).toBe(n));
  it.each(["", "---", "abc", "8.2.1", "1,2,3", "7a", "2022.1x"])("rejeita %j", (t) =>
    expect(parseLocaleNumber(t)).toBeNull(),
  );
});

describe("campos", () => {
  it("placeholders", () => {
    for (const t of ["---", "--", "-", "—", "", "  "]) expect(isPlaceholder(t)).toBe(true);
    expect(isPlaceholder("0")).toBe(false);
  });
  it("numberField: placeholder vira ausente com motivo", () => {
    expect(numberField("---", "sem nota")).toEqual({ status: "missing", reason: "sem nota" });
    expect(numberField("7,5")).toEqual({ status: "found", value: 7.5, raw: "7,5" });
    expect(numberField("x")).toMatchObject({ status: "missing" });
  });
  it("termField", () => {
    expect(termField("2023.2")).toMatchObject({ status: "found", value: "2023.2" });
    expect(termField("---").status).toBe("missing");
    expect(termField("23.2").status).toBe("missing");
  });
  it("textField colapsa espaços", () => expect(textField("  A   B ")).toMatchObject({ value: "A B" }));
});

describe("normalizeStatus", () => {
  it.each([
    ["APROVADO", "approved"],
    ["Aprovada", "approved"],
    ["APR", "approved"],
    ["APRN", "approved"],
    ["Aprovado por média", "approved"],
    ["REPROVADO", "failed_grade"],
    ["REP", "failed_grade"],
    ["REP. NOTA", "failed_grade"],
    ["Reprovado por média", "failed_grade"],
    ["REP. FALTA", "failed_attendance"],
    ["REPF", "failed_attendance"],
    ["Reprovado por frequência", "failed_attendance"],
    ["REP FALTA", "failed_attendance"],
    ["REPMF", "failed_both"],
    ["Reprovado por média e falta", "failed_both"],
    ["MATRICULADO", "in_progress"],
    ["MATR", "in_progress"],
    ["Em andamento", "in_progress"],
    ["PENDENTE", "pending"],
    ["A cursar", "pending"],
    ["TRANCADO", "locked"],
    ["TRANC", "locked"],
    ["EQUIVALÊNCIA", "exempted"],
    ["APROVEITADO", "exempted"],
    ["DISPENSADO", "exempted"],
    ["CUMPRIU", "exempted"],
    ["INCORP", "exempted"],
    ["CANCELADO", "other"],
    ["DESCONHECIDO", "other"],
    ["", "other"],
  ])("%s → %s", (raw, status) => expect(normalizeStatus(raw)).toBe(status));
});

describe("legenda de naturezas", () => {
  it.each([
    ["COMPONENTE CURRICULAR BÁSICO PROFISSIONAL", "mandatory"],
    ["COMPONENTE CURRICULAR COMPLEMENTAR OBRIGATÓRIO", "mandatory"],
    ["COMPONENTE CURRICULAR COMPLEMENTAR OPTATIVO", "elective"],
    ["COMPONENTE CURRICULAR COMPLEMENTAR FLEXÍVEL", "flexible"],
    ["COMPONENTE EXTRACURRICULAR", "extracurricular"],
    ["COMPONENTE CURRICULAR EQUIVALENTE", "equivalent"],
    ["CARGA HORÁRIA", null],
  ])("%s → %s", (d, n) => expect(natureFromDescription(d)).toBe(n));

  it("lê siglas da seção de legendas do documento e ignora o resto", () => {
    const legend = parseNatureLegend(
      docFrom([
        [
          "LEGENDAS",
          "OB COMPONENTE CURRICULAR BÁSICO PROFISSIONAL",
          "OP COMPONENTE CURRICULAR COMPLEMENTAR OPTATIVO",
          "CH CARGA HORÁRIA",
          "Sem SEMESTRE",
        ],
      ]),
    );
    expect(Object.fromEntries(legend)).toEqual({ OB: "mandatory", OP: "elective" });
  });
  it("sem legenda → mapa vazio (nada é suposto)", () => expect(parseNatureLegend(docFrom([["texto"]])).size).toBe(0));
});

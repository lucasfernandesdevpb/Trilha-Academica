import { describe, expect, it } from "vitest";
import { assignCells, cellText, detectHeader, parseDisciplines } from "@/core/parsing";
import { buildLines } from "@/core/extraction";
import { docFromCells, SIGAA_HEADER, sigaaRow, type CellSpec } from "../../helpers/documents";

const line = (cells: readonly CellSpec[]) =>
  buildLines(cells.map(([text, x, width]) => ({ text, x, y: 100, width: width ?? text.length * 4.4, height: 8 })))[0]!;

const legend = new Map([
  ["OB", "mandatory" as const],
  ["OP", "elective" as const],
]);

describe("detectHeader", () => {
  it("reconhece o cabeçalho do SIGAA e ordena as colunas", () => {
    const layout = detectHeader(line(SIGAA_HEADER))!;
    expect(layout.columns.map((c) => c.key)).toEqual([
      "component",
      "workload",
      "type",
      "term",
      "classGroup",
      "grade",
      "status",
    ]);
  });
  it("reconhece layout com colunas em outra ordem e frequência", () => {
    const layout = detectHeader(
      line([
        ["Ano/Período", 34],
        ["Componente Curricular", 95],
        ["Turma", 330],
        ["Freq %", 370],
        ["Média", 420],
        ["Situação", 470],
      ]),
    )!;
    expect(layout.columns.map((c) => c.key)).toEqual([
      "term",
      "component",
      "classGroup",
      "attendance",
      "grade",
      "status",
    ]);
  });
  it("não confunde linhas comuns com cabeçalho", () => {
    expect(
      detectHeader(
        line([
          ["Situação:", 34],
          ["ATIVO", 136],
        ]),
      ),
    ).toBeNull();
    expect(
      detectHeader(
        line([
          ["Nota", 10],
          ["Situação", 60],
        ]),
      ),
    ).toBeNull(); // sem identificação do componente
  });
});

describe("assignCells", () => {
  const layout = detectHeader(line(SIGAA_HEADER))!;
  it("distribui uma linha completa", () => {
    const cells = assignCells(line(sigaaRow("EX1105", "INTRODUÇÃO", "60", "OB", "2022.1", "03", "7.9")), layout);
    expect(cellText(cells, "component")).toBe("EX1105 INTRODUÇÃO");
    expect([cellText(cells, "workload"), cellText(cells, "type"), cellText(cells, "term")]).toEqual([
      "60",
      "OB",
      "2022.1",
    ]);
    expect([cellText(cells, "classGroup"), cellText(cells, "grade"), cellText(cells, "status")]).toEqual([
      "03",
      "7.9",
      "APROVADO",
    ]);
  });
  it("realoca pelo conteúdo: 'PENDENTE' centralizado sob a Nota vai para Situação", () => {
    const cells = assignCells(
      line(sigaaRow("EX1165", "TCC", "60", "CO", undefined, undefined, undefined, "PENDENTE")),
      layout,
    );
    expect(cellText(cells, "grade")).toBeUndefined();
    expect(cellText(cells, "status")).toBe("PENDENTE");
  });
  it("aceita '---' nas colunas de período, turma e nota", () => {
    const cells = assignCells(line(sigaaRow("EX1138", "POO", "60", "OB", "---", "---", "---", "EQUIVALÊNCIA")), layout);
    expect([cellText(cells, "term"), cellText(cells, "classGroup"), cellText(cells, "grade")]).toEqual([
      "---",
      "---",
      "---",
    ]);
    expect(cellText(cells, "status")).toBe("EQUIVALÊNCIA");
  });
});

describe("parseDisciplines", () => {
  const doc = docFromCells([
    [
      [["PERÍODO 1", 272]],
      SIGAA_HEADER,
      sigaaRow("EX1105", "INTRODUÇÃO À SOCIOLOGIA", "60", "OB", "2022.1", "03", "7.9"),
      sigaaRow("ABCD00123", "MATEMÁTICA DISCRETA", "60", "OB", "2022.1", "02", "10.0"),
      sigaaRow("EX1109", "ADMINISTRAÇÃO II", "60", "OB", "2022.2", "01", "3.6", "REP. FALTA"),
      sigaaRow("EX1231", "ÉTICA PROFISSIONAL", "60", "CO", "2023.2", "02", "---", "TRANCADO"),
      [["PERÍODO 8", 272]],
      SIGAA_HEADER,
      sigaaRow("EX1216", "ESTÁGIO SUPERVISIONADO", "300", "OB", undefined, undefined, undefined, "PENDENTE"),
      sigaaRow("EX1300", "TÓPICOS AVANÇADOS EM", "60", "OP", "2024.1", "01", "9,5"),
      [["ENGENHARIA DE SOFTWARE", 90]], // continuação do nome
      [
        ["Verificar autenticidade em https://sigaa.x.br/documentos. Código: 1", 31],
        ["Página", 470],
        ["1", 510],
        ["de", 525],
        ["1", 545],
      ],
    ],
  ]);
  const result = parseDisciplines(doc, legend);
  const byCode = (code: string) => result.disciplines.find((d) => d.code.status === "found" && d.code.value === code)!;

  it("lê todas as linhas, sem ignorar nenhuma, e conta as tabelas", () => {
    expect(result.disciplines).toHaveLength(6);
    expect(result.tables).toBe(2);
    expect(result.skippedRows).toBe(0);
    expect(result.warnings).toEqual([]);
  });
  it("preenche todos os campos de uma linha completa", () => {
    expect(byCode("EX1105")).toMatchObject({
      section: { status: "found", value: "PERÍODO 1" },
      name: { status: "found", value: "INTRODUÇÃO À SOCIOLOGIA" },
      term: { status: "found", value: "2022.1" },
      workloadHours: { status: "found", value: 60 },
      grade: { status: "found", value: 7.9 },
      classGroup: { status: "found", value: "03" },
      typeCode: { status: "found", value: "OB" },
      nature: "mandatory",
      status: "approved",
      rawStatus: "APROVADO",
      page: 1,
    });
  });
  it("códigos com letras e nota 10", () => expect(byCode("ABCD00123").grade).toMatchObject({ value: 10 }));
  it("reprovação por falta mantém a nota e o texto original", () =>
    expect(byCode("EX1109")).toMatchObject({
      status: "failed_attendance",
      rawStatus: "REP. FALTA",
      grade: { value: 3.6 },
    }));
  it("título de seção logo após a última linha NÃO é colado ao nome (regressão)", () => {
    expect(byCode("EX1231").name).toMatchObject({ value: "ÉTICA PROFISSIONAL" });
    expect(result.disciplines.some((d) => d.name.status === "found" && /PERÍODO/.test(d.name.value))).toBe(false);
  });
  it("trancada fica sem nota (sem inventar)", () =>
    expect(byCode("EX1231")).toMatchObject({ status: "locked", grade: { status: "missing" }, nature: "unknown" }));
  it("pendente: sem período, turma e nota", () =>
    expect(byCode("EX1216")).toMatchObject({
      status: "pending",
      workloadHours: { value: 300 },
      term: { status: "missing" },
      grade: { status: "missing" },
      classGroup: { status: "missing" },
      section: { value: "PERÍODO 8" },
    }));
  it("junta nome quebrado em duas linhas e lê nota com vírgula", () =>
    expect(byCode("EX1300")).toMatchObject({
      name: { value: "TÓPICOS AVANÇADOS EM ENGENHARIA DE SOFTWARE" },
      grade: { value: 9.5 },
      nature: "elective",
    }));
  it("não trata o rodapé como disciplina", () =>
    expect(result.disciplines.some((d) => d.rawStatus.includes("Página"))).toBe(false));

  it("descarta nota fora da escala com aviso, e lista situações desconhecidas", () => {
    const odd = parseDisciplines(
      docFromCells([
        [
          SIGAA_HEADER,
          sigaaRow("1000001", "X", "60", "OB", "2022.1", "01", "85"),
          sigaaRow("1000002", "Y", "60", "OB", "2022.1", "01", "7.0", "CANCELADO"),
        ],
      ]),
      legend,
    );
    expect(odd.disciplines[0]!.grade).toMatchObject({ status: "missing", reason: "nota fora da escala 0–10" });
    expect(odd.disciplines[1]!.status).toBe("other");
    expect(odd.warnings.join(" ")).toMatch(/1 nota\(s\) fora da escala.*CANCELADO/s);
  });

  it("linha de um só fragmento longe do nome (ex.: 'TOTALIZAÇÃO' centralizado) não é continuação", () => {
    const r = parseDisciplines(
      docFromCells([
        [
          SIGAA_HEADER,
          sigaaRow("1000001", "ANÁLISE DE SISTEMAS", "60", "OB", "2022.1", "01", "7.0"),
          [["TOTALIZAÇÃO", 270]],
        ],
      ]),
      legend,
    );
    expect(r.disciplines[0]!.name).toMatchObject({ value: "ANÁLISE DE SISTEMAS" });
  });

  it("continuação alinhada mas distante (outra linha da página) não é colada", () => {
    const r = parseDisciplines(
      docFromCells([
        [SIGAA_HEADER, sigaaRow("1000001", "NOME A", "60", "OB", "2022.1", "01", "7.0"), [], [], [["TEXTO SOLTO", 90]]],
      ]),
      legend,
    );
    expect(r.disciplines[0]!.name).toMatchObject({ value: "NOME A" });
  });

  it("conta linhas com cara de disciplina que não puderam ser lidas", () => {
    const broken = parseDisciplines(
      docFromCells([
        [
          SIGAA_HEADER,
          [
            ["1000001", 45, 31],
            ["NOME", 90],
            ["60", 368, 9],
          ],
        ],
      ]),
      legend,
    );
    expect(broken.disciplines).toHaveLength(0);
    expect(broken.skippedRows).toBe(1);
    expect(broken.warnings[0]).toMatch(/1 linha\(s\)/);
  });

  it("tabela que continua na página seguinte sem repetir o cabeçalho", () => {
    const twoPages = parseDisciplines(
      docFromCells([
        [SIGAA_HEADER, sigaaRow("1000001", "A", "60", "OB", "2022.1", "01", "7.0")],
        [sigaaRow("1000002", "B", "60", "OB", "2022.2", "01", "8.0")],
      ]),
      legend,
    );
    expect(twoPages.disciplines.map((d) => d.page)).toEqual([1, 2]);
  });

  it("layout alternativo: período na 1ª coluna, código junto do nome, frequência", () => {
    const alt = parseDisciplines(
      docFromCells([
        [
          [
            ["Ano/Período", 34],
            ["Componente Curricular", 95],
            ["Turma", 330],
            ["Freq %", 370],
            ["Média", 420],
            ["Situação", 470],
          ],
          [
            ["2020.1", 34],
            ["EXA0001 - FUNDAMENTOS", 95],
            ["01", 330],
            ["90.0", 370],
            ["6,5", 420],
            ["APR", 470],
          ],
          [
            ["2021.1", 34],
            ["EXA0004 - ESTATÍSTICA", 95],
            ["01", 330],
            ["--", 370],
            ["--", 420],
            ["TRANC", 470],
          ],
        ],
      ]),
      new Map(),
    );
    expect(alt.disciplines).toHaveLength(2);
    expect(alt.disciplines[0]).toMatchObject({
      code: { value: "EXA0001" },
      name: { value: "FUNDAMENTOS" },
      attendancePercent: { value: 90 },
      grade: { value: 6.5 },
      status: "approved",
      workloadHours: { status: "missing" },
      nature: "unknown",
    });
    expect(alt.disciplines[1]).toMatchObject({ status: "locked", attendancePercent: { status: "missing" } });
  });
});

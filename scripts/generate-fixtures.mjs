/**
 * Gera os PDFs de teste em tests/fixtures/pdf/ — TODOS com dados FICTÍCIOS.
 *
 *   node scripts/generate-fixtures.mjs
 *
 * Os PDFs gerados são versionados (os testes não dependem deste script rodar).
 * `protegido.pdf` exige o `qpdf` instalado; sem ele, o arquivo existente é mantido.
 *
 * Os históricos sintéticos imitam a ESTRUTURA observada em históricos reais do SIGAA
 * (rótulos e valores como textos separados, itens fora da ordem de leitura, CRA em
 * linha própria, rodapé "Página X de Y"), sem copiar dados de nenhum aluno.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const OUT = path.resolve("tests/fixtures/pdf");
fs.mkdirSync(OUT, { recursive: true });

// Gerador pseudoaleatório determinístico (fixtures idênticas a cada execução).
let seed = 42;
const random = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const shuffle = (arr) =>
  arr
    .map((v) => [random(), v])
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);

async function newDoc(meta = {}) {
  const doc = await PDFDocument.create();
  doc.setCreator(meta.creator ?? "Gerador de fixtures (dados fictícios)");
  doc.setProducer("pdf-lib");
  doc.setCreationDate(new Date("2026-01-01T12:00:00Z"));
  doc.setModificationDate(new Date("2026-01-01T12:00:00Z"));
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  return { doc, font, bold };
}

/** Desenha uma lista de textos {t, x, y, size?, bold?} em ordem embaralhada. */
function drawShuffled(page, items, fonts) {
  for (const it of shuffle(items)) {
    page.drawText(it.t, {
      x: it.x,
      y: it.y,
      size: it.size ?? 8,
      font: it.bold ? fonts.bold : fonts.font,
      color: rgb(0, 0, 0),
    });
  }
}

const save = async (name, doc) => fs.writeFileSync(path.join(OUT, name), await doc.save({ useObjectStreams: false }));

// ---------------------------------------------------------------------------
// 1) Histórico SIGAA sintético (3 páginas)
// ---------------------------------------------------------------------------
const STUDENT = { name: "ALUNA FICTÍCIA DE EXEMPLO", registration: "20210000001", cpf: "000.000.000-00" };

const TERMS = [
  {
    title: "PERÍODO 1",
    rows: [
      ["EX0101", "INTRODUÇÃO À PROGRAMAÇÃO", "60", "OB", "2021.1", "01", "8.5", "APROVADO"],
      ["EX0102", "CÁLCULO I", "90", "OB", "2021.1", "02", "4.2", "REPROVADO"],
      ["EX0103", "LÓGICA MATEMÁTICA", "60", "OB", "2021.1", "01", "7.0", "APROVADO"],
      ["EX0104", "INGLÊS INSTRUMENTAL", "30", "OP", "2021.1", "01", "---", "TRANCADO"],
    ],
  },
  {
    title: "PERÍODO 2",
    rows: [
      ["EX0102", "CÁLCULO I", "90", "OB", "2021.2", "01", "6.8", "APROVADO"],
      ["EX0201", "ESTRUTURA DE DADOS", "60", "OB", "2021.2", "01", "9.1", "APROVADO"],
      ["EX0202", "ÁLGEBRA LINEAR", "60", "OB", "2021.2", "03", "3.0", "REP. FALTA"],
      ["EX0203", "METODOLOGIA CIENTÍFICA", "30", "CO", "---", "---", "---", "DISPENSADO"],
    ],
  },
  {
    title: "PERÍODO 3",
    rows: [
      ["EX0202", "ÁLGEBRA LINEAR", "60", "OB", "2022.1", "01", "7.6", "APROVADO"],
      ["EX0301", "BANCO DE DADOS", "60", "OB", "2022.1", "01", "8.0", "APROVADO"],
      ["EX0302", "REDES DE COMPUTADORES", "60", "OB", "2026.1", "01", "---", "MATRICULADO"],
      [
        "EX0303",
        "TÓPICOS ESPECIAIS EM ENGENHARIA DE",
        "60",
        "OP",
        "2022.1",
        "01",
        "9,5",
        "APROVADO",
        "SOFTWARE E SISTEMAS",
      ],
    ],
  },
];
const PENDING = [
  ["EX0401", "TRABALHO DE CONCLUSÃO DE CURSO", "60", "OB", "PENDENTE"],
  ["EX0402", "ESTÁGIO SUPERVISIONADO", "300", "OB", "PENDENTE"],
];
const COLS = [34, 90, 360, 395, 425, 470, 500, 528];

function header(items, issued) {
  items.push(
    { t: "UFEX - Universidade Federal de Exemplo", x: 210, y: 813, bold: true },
    { t: "PRG - Pró-Reitoria de Graduação", x: 228, y: 803 },
    { t: "Cidade Exemplo - EX - Cep: 00000-000", x: 225, y: 793, size: 7 },
  );
  if (issued)
    items.push(
      { t: "Histórico Escolar", x: 255, y: 768, size: 10, bold: true },
      { t: "Emitido em", x: 448, y: 768.6, size: 7 },
      { t: "01/03/2026 às 10:00h", x: 490, y: 768.6, size: 7 },
    );
}
function footer(items, n, total) {
  items.push(
    {
      t: "Verificar autenticidade em https://sigaa.ufex.edu.br/sigaa/documentos. Código de verificação: 0000000000",
      x: 31,
      y: 60.5,
      size: 7,
    },
    { t: "Página", x: 470, y: 58.5 },
    { t: String(n), x: 510, y: 58.5 },
    { t: "de", x: 525, y: 58.5 },
    { t: String(total), x: 545, y: 58.5 },
  );
}
function table(items, title, rows, startY, pending = false) {
  let y = startY;
  items.push({ t: title, x: 270, y, bold: true });
  y -= 12;
  const headers = ["Componente Curricular", "CH", "Tipo", "Ano/Sem", "Turma", "Nota", "Situação"];
  [90, 360, 395, 425, 470, 500, 528].forEach((x, i) => items.push({ t: headers[i], x, y, bold: true }));
  for (const row of rows) {
    y -= 11;
    if (pending) {
      const [code, name, ch, type, status] = row;
      [
        [code, 34],
        [name, 90],
        [ch, 360],
        [type, 395],
        [status, 470],
      ].forEach(([t, x]) => items.push({ t, x, y }));
    } else {
      row.slice(0, 8).forEach((t, i) => items.push({ t, x: COLS[i], y }));
      if (row[8]) {
        y -= 10; // continuação do nome na linha de baixo
        items.push({ t: row[8], x: COLS[1], y });
      }
    }
  }
  return y - 16;
}

async function sigaaSynthetic({ pages = [1, 2, 3] } = {}) {
  const fonts = await newDoc({ creator: "JasperReports (HistoricoDiscenteExemplo)" });
  const builders = {
    1: () => {
      const it = [];
      header(it, true);
      it.push({ t: "DADOS PESSOAIS", x: 264, y: 675, bold: true });
      const kv = [
        ["Matrícula:", STUDENT.registration, 661],
        ["Nome:", STUDENT.name, 647],
        ["CPF:", STUDENT.cpf, 633],
      ];
      for (const [k, v, y] of kv) it.push({ t: k, x: 34, y }, { t: v, x: 136, y: y - 0.1 });
      it.push({ t: "DADOS ACADÊMICOS", x: 259, y: 600, bold: true });
      const acad = [
        ["Curso:", "CIÊNCIA DA COMPUTAÇÃO (BACHARELADO) - Campus Exemplo - Matutino - Presencial", 586],
        ["Currículo:", "0000001", 572],
        ["Ano/Per. Inicial:", "2021.1", 558],
        ["Status:", "ATIVO", 544],
        ["Forma de Ingresso:", "SiSU", 530],
        ["Prazo p/ Conclusão:", "2025.1 / 2027.1", 516],
      ];
      for (const [k, v, y] of acad) it.push({ t: k, x: 34, y }, { t: v, x: 136, y: y + 0.9 });
      it.push(
        { t: "Período Letivo Atual:", x: 324, y: 544 },
        { t: "4 (Mínimo: 8 , Máximo: 12) de 10", x: 402, y: 544 },
      );
      it.push({ t: "Trancamentos:", x: 345, y: 558 }, { t: "1 / 4", x: 402, y: 558 });
      it.push({ t: "CRA:", x: 379, y: 496 }, { t: "7.45", x: 464, y: 478, size: 18, bold: true });
      footer(it, 1, 3);
      return it;
    },
    2: () => {
      const it = [];
      header(it, false);
      it.push({ t: "Histórico Escolar - Emitido 01/03/2026 às 10:00h", x: 34, y: 740 });
      it.push(
        { t: "Nome:", x: 33, y: 726 },
        { t: STUDENT.name, x: 58, y: 726 },
        { t: "Matrícula:", x: 459, y: 726 },
        { t: STUDENT.registration, x: 500, y: 726 },
      );
      let y = 700;
      for (const term of TERMS) y = table(it, term.title, term.rows, y);
      footer(it, 2, 3);
      return it;
    },
    3: () => {
      const it = [];
      header(it, false);
      let y = table(it, "PERÍODO 4", PENDING, 760, true);
      it.push({ t: "TOTALIZAÇÃO", x: 270, y, bold: true });
      it.push({ t: "Exigido", x: 34, y: y - 14 }, { t: "3000", x: 520, y: y - 14 });
      it.push({ t: "Integralizado", x: 34, y: y - 26 }, { t: "480", x: 520, y: y - 26 });
      it.push({ t: "Pendente", x: 34, y: y - 38 }, { t: "2520", x: 520, y: y - 38 });
      y -= 70;
      it.push({ t: "LEGENDAS", x: 270, y, bold: true });
      [
        ["OB", "COMPONENTE CURRICULAR OBRIGATÓRIO"],
        ["OP", "COMPONENTE CURRICULAR OPTATIVO"],
        ["CO", "COMPONENTE CURRICULAR COMPLEMENTAR OBRIGATÓRIO"],
        ["CH", "CARGA HORÁRIA"],
        ["CRA", "COEFICIENTE DE RENDIMENTO ACADÊMICO"],
      ].forEach(([k, v], i) => it.push({ t: k, x: 60, y: y - 12 * (i + 1) }, { t: v, x: 120, y: y - 12 * (i + 1) }));
      footer(it, 3, 3);
      return it;
    },
  };
  for (const n of pages) {
    const page = fonts.doc.addPage([595, 842]);
    drawShuffled(page, builders[n](), fonts);
  }
  return fonts.doc;
}

// ---------------------------------------------------------------------------
// 2) Layout alternativo: siglas de situação, rótulos e rodapé diferentes
// ---------------------------------------------------------------------------
async function sigaaAlternative() {
  const fonts = await newDoc({ creator: "Gerador de fixtures" });
  const rows = [
    ["2020.1", "EXA0001 - FUNDAMENTOS DE MATEMÁTICA", "01", "90.0", "6,5", "APR"],
    ["2020.1", "EXA0002 - PROGRAMAÇÃO ESTRUTURADA", "02", "40.0", "2,0", "REPF"],
    ["2020.2", "EXA0002 - PROGRAMAÇÃO ESTRUTURADA", "01", "100.0", "8,0", "APR"],
    ["2020.2", "EXA0003 - FÍSICA GERAL", "01", "85.0", "4,0", "REP"],
    ["2021.1", "EXA0004 - ESTATÍSTICA", "01", "--", "--", "TRANC"],
    ["2026.1", "EXA0005 - COMPILADORES", "01", "--", "--", "MATR"],
  ];
  for (const n of [1, 2]) {
    const page = fonts.doc.addPage([595, 842]);
    const it = [
      { t: "UNIVERSIDADE ESTADUAL DE EXEMPLO", x: 190, y: 810, bold: true },
      { t: "Histórico Acadêmico", x: 250, y: 790, size: 11, bold: true },
      { t: "SIGAA - Sistema Integrado de Gestão de Atividades Acadêmicas", x: 34, y: 40, size: 7 },
      { t: `Pág. ${n}/2`, x: 520, y: 40, size: 7 },
    ];
    if (n === 1) {
      it.push({ t: "Matrícula:", x: 34, y: 760 }, { t: "2020000002", x: 110, y: 760 });
      it.push({ t: "Discente:", x: 34, y: 746 }, { t: "ALUNO FICTÍCIO SEGUNDO", x: 110, y: 746 });
      it.push({ t: "IRA:", x: 34, y: 732 }, { t: "6,8", x: 110, y: 732 });
      ["Ano/Período", "Componente Curricular", "Turma", "Freq %", "Média", "Situação"].forEach((t, i) =>
        it.push({ t, x: [34, 95, 330, 370, 420, 470][i], y: 700, bold: true }),
      );
      rows.forEach((r, ri) =>
        r.forEach((t, i) => it.push({ t, x: [34, 95, 330, 370, 420, 470][i], y: 686 - 12 * ri })),
      );
      it.push({ t: "Carga Horária Integralizada:", x: 34, y: 600 }, { t: "390 h", x: 160, y: 600 });
    } else {
      it.push({
        t: "Legenda: APR - Aprovado, REP - Reprovado, REPF - Reprovado por Falta, TRANC - Trancado, MATR - Matriculado",
        x: 34,
        y: 760,
        size: 7,
      });
    }
    drawShuffled(page, it, fonts);
  }
  return fonts.doc;
}

// ---------------------------------------------------------------------------
// 3) Histórico acadêmico de OUTRO sistema (sem SIGAA)
// ---------------------------------------------------------------------------
async function otherSystem() {
  const fonts = await newDoc({ creator: "Sistema Acadêmico Exemplo 3.2" });
  const page = fonts.doc.addPage([595, 842]);
  const it = [
    { t: "FACULDADE EXEMPLO DE TECNOLOGIA", x: 190, y: 810, bold: true },
    { t: "Histórico Escolar", x: 250, y: 790, size: 11, bold: true },
    { t: "Matrícula:", x: 34, y: 760 },
    { t: "999999", x: 110, y: 760 },
    { t: "Disciplina", x: 34, y: 730, bold: true },
    { t: "CH", x: 300, y: 730, bold: true },
    { t: "Nota", x: 350, y: 730, bold: true },
    { t: "Situação", x: 420, y: 730, bold: true },
    { t: "Semestre", x: 500, y: 730, bold: true },
  ];
  [
    ["ALGORITMOS", "80", "7,5", "Aprovado", "2022.1"],
    ["CÁLCULO", "80", "3,5", "Reprovado", "2022.1"],
    ["CÁLCULO", "80", "6,0", "Aprovado", "2022.2"],
    ["FÍSICA", "60", "5,0", "Aprovado", "2022.2"],
  ].forEach((r, ri) => r.forEach((t, i) => it.push({ t, x: [34, 300, 350, 420, 500][i], y: 716 - 12 * ri })));
  it.push(
    { t: "Coeficiente de Rendimento: 6,2", x: 34, y: 640 },
    { t: "Documento emitido pelo Sistema Acadêmico Exemplo", x: 34, y: 40, size: 7 },
  );
  drawShuffled(page, it, fonts);
  return fonts.doc;
}

// ---------------------------------------------------------------------------
// 4) Documento comum (não acadêmico)
// ---------------------------------------------------------------------------
async function commonDocument() {
  const fonts = await newDoc();
  const page = fonts.doc.addPage([595, 842]);
  const lines = [
    "Relatório mensal de atividades",
    "Este documento descreve as atividades realizadas pela equipe no mês de fevereiro.",
    "Foram concluídas as tarefas de planejamento, revisão de orçamento e atendimento.",
    "As próximas etapas incluem a reunião com fornecedores e a entrega do inventário.",
    "Responsável: Setor Administrativo Fictício",
  ];
  lines.forEach((t, i) =>
    page.drawText(t, { x: 50, y: 780 - 18 * i, size: i === 0 ? 14 : 10, font: i === 0 ? fonts.bold : fonts.font }),
  );
  return fonts.doc;
}

// ---------------------------------------------------------------------------
// 5) PDF sem texto (simula digitalização: apenas formas)
// ---------------------------------------------------------------------------
async function noText() {
  const { doc } = await newDoc();
  const page = doc.addPage([595, 842]);
  for (let i = 0; i < 30; i++)
    page.drawRectangle({ x: 40, y: 780 - i * 22, width: 300 + (i % 5) * 40, height: 8, color: rgb(0.2, 0.2, 0.2) });
  return doc;
}

// ---------------------------------------------------------------------------
// 6) Muitas páginas
// ---------------------------------------------------------------------------
async function manyPages(count) {
  const fonts = await newDoc();
  for (let i = 1; i <= count; i++) {
    const page = fonts.doc.addPage([595, 842]);
    page.drawText(`Página ${i} de um documento longo de exemplo, sem relação com histórico.`, {
      x: 50,
      y: 780,
      size: 10,
      font: fonts.font,
    });
  }
  return fonts.doc;
}

// ---------------------------------------------------------------------------
// 7) SIGAA reconhecível, mas sem tabela legível (cada linha é um texto único, sem colunas)
// ---------------------------------------------------------------------------
async function sigaaWithoutTable() {
  const fonts = await newDoc({ creator: "Gerador de fixtures" });
  const page = fonts.doc.addPage([595, 842]);
  [
    "UFEX - Universidade Federal de Exemplo",
    "Histórico Escolar Emitido em 01/03/2026 às 10:00h",
    "Matrícula: 20210000003",
    "Componente Curricular CH Tipo Ano/Sem Turma Nota Situação",
    "EX0101 DISCIPLINA A 60 OB 2021.1 01 8.0 APROVADO",
    "EX0102 DISCIPLINA B 60 OB 2021.2 01 3.0 REPROVADO",
    "EX0103 DISCIPLINA C 60 OB 2022.1 01 7.0 APROVADO",
    "CRA: 6.00",
    "Verificar autenticidade em https://sigaa.ufex.edu.br/sigaa/documentos. Código de verificação: 0 Página 1 de 1",
  ].forEach((t, i) => page.drawText(t, { x: 34, y: 800 - i * 14, size: 8, font: fonts.font }));
  return fonts.doc;
}

await save("sigaa-sem-tabela.pdf", await sigaaWithoutTable());
await save("sigaa-sintetico.pdf", await sigaaSynthetic());
await save("sigaa-incompleto.pdf", await sigaaSynthetic({ pages: [1, 2] }));
await save("sigaa-layout-alternativo.pdf", await sigaaAlternative());
await save("outro-sistema.pdf", await otherSystem());
await save("documento-comum.pdf", await commonDocument());
await save("sem-texto.pdf", await noText());
await save("muitas-paginas.pdf", await manyPages(41));

const full = fs.readFileSync(path.join(OUT, "sigaa-sintetico.pdf"));
fs.writeFileSync(path.join(OUT, "truncado.pdf"), full.subarray(0, Math.floor(full.length * 0.5)));
fs.writeFileSync(
  path.join(OUT, "corrompido.pdf"),
  Buffer.concat([
    Buffer.from("%PDF-1.4\n"),
    Buffer.from(Array.from({ length: 2000 }, () => Math.floor(random() * 256))),
  ]),
);

try {
  execFileSync("qpdf", [
    "--encrypt",
    "senha-ficticia",
    "senha-dono",
    "256",
    "--",
    path.join(OUT, "sigaa-sintetico.pdf"),
    path.join(OUT, "protegido.pdf"),
  ]);
} catch {
  console.warn("qpdf indisponível: mantendo protegido.pdf existente.");
}
console.log("Fixtures geradas em", OUT, fs.readdirSync(OUT));

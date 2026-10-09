import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { analyze, expectReview, fixturePdf, uploadRegion } from "./helpers";

const REAL_HISTORY = path.resolve("tests/fixtures/private/historico-real.pdf");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("lê o PDF no navegador (Web Worker), reconhece e abre a conferência", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  const workers: string[] = [];
  page.on("worker", (w) => workers.push(w.url()));

  await analyze(page, fixturePdf("sigaa-sintetico.pdf"));
  await expectReview(page);
  await expect(
    page.getByText(/Histórico emitido em 01\/03\/2026 · 3 páginas · 14 componentes curriculares lidos/),
  ).toBeVisible();

  // Worker ESTÁTICO autocontido servido pelo app (não o bootstrap do Turbopack, que usa importScripts/eval
  // e falha no Safari sob a CSP). Versão na URL contra cache antigo.
  expect(workers.length, "pdf.js deve rodar em um Web Worker").toBeGreaterThan(0);
  for (const url of workers) expect(new URL(url).pathname).toBe("/pdfjs/pdf.worker.min.mjs");
  expect(new URL(workers[0]!).searchParams.get("v")).toMatch(/^\d+\.\d+\.\d+$/);
  const head = await page.request.head(workers[0]!);
  expect(head.headers()["content-type"]).toMatch(/javascript/);
  expect(problems).toEqual([]);
});

test("layout alternativo do SIGAA também é lido", async ({ page }) => {
  await analyze(page, fixturePdf("sigaa-layout-alternativo.pdf"));
  await expectReview(page);
  await expect(page.getByText(/6 componentes curriculares lidos/)).toBeVisible();
  // Sem CRA e sem CH no documento: nada é apresentado como oficial nem estimado; o IRA aparece separado.
  await expect(page.getByTestId("indicator-cra")).toContainText("Não disponível");
  await expect(page.getByTestId("indicator-cra")).not.toContainText("Oficial");
  await page.getByRole("tab", { name: "Dados lidos" }).click();
  await expect(page.getByText("Outros índices informados no histórico: IRA 6,80")).toBeVisible();
  // Sem data de emissão: o cabeçalho não mostra "Histórico emitido em".
  await expect(page.getByText(/emitido em/i)).toHaveCount(0);
});

const FAILURES = [
  ["sem-texto.pdf", "O PDF não contém texto legível", "extraction"],
  ["protegido.pdf", "O PDF está protegido por senha", "extraction"],
  ["corrompido.pdf", "O PDF parece estar corrompido", "extraction"],
  ["truncado.pdf", "O PDF parece estar corrompido", "extraction"],
  ["muitas-paginas.pdf", "O PDF tem páginas demais", "extraction"],
  ["documento-comum.pdf", "Não reconhecemos este documento", "validation"],
  ["outro-sistema.pdf", "Histórico de outro sistema acadêmico", "validation"],
  ["sigaa-incompleto.pdf", "Histórico incompleto", "validation"],
  ["sigaa-sem-tabela.pdf", "Não conseguimos ler as disciplinas", "parsing"],
] as const;

for (const [file, title, stage] of FAILURES) {
  test(`${file} → "${title}"`, async ({ page }) => {
    await analyze(page, fixturePdf(file));
    const alert = uploadRegion(page).getByRole("alert");
    await expect(alert).toContainText(title, { timeout: 15_000 });
    await expect(page.locator(`[data-stage="${stage}"]`)).toHaveAttribute("data-status", "error");
    // Sempre há um caminho de saída claro.
    await page.getByRole("button", { name: /escolher outro arquivo/i }).click();
    await expect(page.getByText(/arraste o pdf para cá/i)).toBeVisible();
  });
}

test("leitor de PDF: não é baixado na página inicial; worker pré-carregado ao selecionar o arquivo", async ({
  page,
}) => {
  const workers: string[] = [];
  page.on("worker", (w) => workers.push(w.url()));
  const scripts: string[] = [];
  page.on("request", (r) => r.resourceType() === "script" && scripts.push(r.url()));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const before = scripts.length;
  await page.getByLabel(/selecionar histórico/i).setInputFiles(fixturePdf("sigaa-sintetico.pdf"));
  await page.waitForLoadState("networkidle");
  expect(scripts.length, "pré-carregamento ao selecionar o arquivo").toBeGreaterThan(before);
  await expect.poll(() => workers.length, { message: "worker criado antes do clique em Analisar" }).toBeGreaterThan(0);
});

test.describe(() => {
  test.skip(!fs.existsSync(REAL_HISTORY), "histórico real (privado) ausente");

  test("histórico REAL: reconhecido no navegador sem enviar dados e sem logar conteúdo", async ({ page }) => {
    const nonGet: string[] = [];
    const logs: string[] = [];
    page.on("request", (r) => r.method() !== "GET" && nonGet.push(r.method()));
    page.on("console", (m) => logs.push(m.text()));
    await analyze(page, { name: "historico.pdf", mimeType: "application/pdf", buffer: fs.readFileSync(REAL_HISTORY) });
    await expectReview(page);
    // Lido sem avisos (validação cruzada confere) e com CRA oficial encontrado.
    await expect(page.getByText("Alguns trechos merecem uma conferência")).toHaveCount(0);
    await expect(page.getByTestId("indicator-cra")).toContainText("Oficial");
    expect(nonGet).toEqual([]);
    // Nenhum log contém trechos do documento (ex.: rótulos dos dados pessoais).
    expect(logs.filter((l) => /CPF|Filiação|Matrícula|Nome:|APROVADO|REPROVADO/i.test(l))).toEqual([]);
  });
});

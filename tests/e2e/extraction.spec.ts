import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { analyze, fixturePdf, RECOGNIZED, uploadRegion } from "./helpers";

const REAL_HISTORY = path.resolve("tests/fixtures/private/historico-real.pdf");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("lê o PDF no navegador (Web Worker) e reconhece o histórico SIGAA", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  const workers: string[] = [];
  page.on("worker", (w) => workers.push(w.url()));

  await analyze(page, fixturePdf("sigaa-sintetico.pdf"));
  await expect(uploadRegion(page).getByText(RECOGNIZED)).toBeVisible({ timeout: 15_000 });

  const summary = page.getByTestId("recognition-summary");
  await expect(summary).toContainText("UFEX - Universidade Federal de Exemplo");
  await expect(summary).toContainText("3 de 3 — completo");
  await expect(summary).toContainText("01/03/2026");
  await expect(summary).toContainText(/Alta \(\d+%\)/);
  // Privacidade: o resumo não exibe nome nem matrícula.
  await expect(uploadRegion(page)).not.toContainText("ALUNA FICTÍCIA");
  await expect(uploadRegion(page)).not.toContainText("20210000001");

  // O Turbopack embrulha o worker do pdf.js no seu carregador ("turbopack-worker").
  expect(workers.length, "pdf.js deve rodar em um Web Worker").toBeGreaterThan(0);
  expect(workers.every((u) => u.startsWith("http://localhost")), "worker servido pela própria aplicação").toBe(true);
  expect(problems).toEqual([]);
});

test("layout alternativo do SIGAA também é reconhecido", async ({ page }) => {
  await analyze(page, fixturePdf("sigaa-layout-alternativo.pdf"));
  await expect(page.getByText(RECOGNIZED)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("recognition-summary")).toContainText("sem numeração no rodapé");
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
] as const;

for (const [file, title, stage] of FAILURES) {
  test(`${file} → "${title}"`, async ({ page }) => {
    await analyze(page, fixturePdf(file));
    const alert = uploadRegion(page).getByRole("alert");
    await expect(alert).toContainText(title, { timeout: 15_000 });
    await expect(page.locator(`[data-stage="${stage}"]`)).toHaveAttribute("data-status", "error");
    // Sempre há um caminho de saída claro.
    await page.getByRole("button", { name: /escolher outro arquivo/i }).click();
    await expect(page.getByText(/arraste o pdf aqui/i)).toBeVisible();
  });
}

test("leitor de PDF: não é baixado na página inicial; worker pré-carregado ao selecionar o arquivo", async ({ page }) => {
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
    await expect(page.getByText(RECOGNIZED)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("recognition-summary")).toContainText(/\d+ de \d+ — completo/);
    expect(nonGet).toEqual([]);
    // Nenhum log contém trechos do documento (ex.: rótulos dos dados pessoais).
    expect(logs.filter((l) => /CPF|Filiação|Matrícula|Nome:/i.test(l))).toEqual([]);
  });
});

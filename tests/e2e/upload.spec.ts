import { expect, test, type Page } from "@playwright/test";
import { buildMinimalPdf, NOT_A_PDF_CONTENT } from "../fixtures/files";
import { fixturePdf, RECOGNIZED } from "./helpers";

const fileInput = (page: Page) => page.getByLabel(/selecionar histórico/i);
const pdfPayload = (buffer = Buffer.from(buildMinimalPdf()), name = "historico.pdf", mimeType = "application/pdf") => ({
  name,
  mimeType,
  buffer,
});

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("fluxo completo: seleção → processamento → histórico reconhecido", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") requests.push(`${r.method()} ${r.url()}`);
  });

  await fileInput(page).setInputFiles(fixturePdf("sigaa-sintetico.pdf"));
  await expect(page.getByTestId("selected-file-name")).toHaveText("sigaa-sintetico.pdf");
  await page.getByRole("button", { name: /analisar histórico/i }).click();

  // Progresso visível durante o processamento.
  await expect(page.locator('[data-stage="upload"]')).toHaveAttribute("data-status", /running|done/);
  await expect(page.getByText(RECOGNIZED)).toBeVisible();
  for (const stage of ["upload", "extraction", "validation"]) {
    await expect(page.locator(`[data-stage="${stage}"]`)).toHaveAttribute("data-status", "done");
  }
  for (const stage of ["parsing", "analysis"]) {
    await expect(page.locator(`[data-stage="${stage}"]`)).toHaveAttribute("data-status", "unavailable");
  }

  // Privacidade: nenhum envio de dados (POST/PUT) durante o fluxo.
  expect(requests).toEqual([]);

  await page.getByRole("button", { name: /enviar outro arquivo/i }).click();
  await expect(page.getByText(/arraste o pdf aqui/i)).toBeVisible();
});

test("rejeita imagem com mensagem clara", async ({ page }) => {
  await fileInput(page).setInputFiles(pdfPayload(Buffer.from("x"), "foto.png", "image/png"));
  await expect(page.getByRole("region", { name: "Seu histórico do SIGAA" }).getByRole("alert")).toContainText("Formato não suportado");
});

test("rejeita arquivo vazio", async ({ page }) => {
  await fileInput(page).setInputFiles(pdfPayload(Buffer.alloc(0)));
  await expect(page.getByRole("region", { name: "Seu histórico do SIGAA" }).getByRole("alert")).toContainText("O arquivo está vazio");
});

test("rejeita arquivo acima de 10 MB", async ({ page }) => {
  await fileInput(page).setInputFiles(pdfPayload(Buffer.alloc(10 * 1024 * 1024 + 1, 0x25)));
  await expect(page.getByRole("region", { name: "Seu histórico do SIGAA" }).getByRole("alert")).toContainText("Arquivo muito grande");
});

test("rejeita .pdf corrompido/falso após análise do conteúdo", async ({ page }) => {
  await fileInput(page).setInputFiles(pdfPayload(Buffer.from(NOT_A_PDF_CONTENT)));
  await page.getByRole("button", { name: /analisar histórico/i }).click();
  await expect(page.getByRole("region", { name: "Seu histórico do SIGAA" }).getByRole("alert")).toContainText("Este arquivo não é um PDF válido");
  await expect(page.locator('[data-stage="upload"]')).toHaveAttribute("data-status", "error");
  await expect(page.locator('[data-stage="extraction"]')).toHaveAttribute("data-status", "skipped");
  await page.getByRole("button", { name: /escolher outro arquivo/i }).click();
  await expect(page.getByText(/arraste o pdf aqui/i)).toBeVisible();
});

test("aceita o mesmo arquivo novamente após um erro", async ({ page }) => {
  const bad = pdfPayload(Buffer.from("x"), "foto.png", "image/png");
  await fileInput(page).setInputFiles(bad);
  await expect(page.getByRole("region", { name: "Seu histórico do SIGAA" }).getByRole("alert")).toBeVisible();
  await fileInput(page).setInputFiles(pdfPayload());
  await expect(page.getByTestId("selected-file-name")).toBeVisible();
});

test("arrastar e soltar funciona", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium");
  const dataTransfer = await page.evaluateHandle((pdf) => {
    const dt = new DataTransfer();
    dt.items.add(new File([pdf], "arrastado.pdf", { type: "application/pdf" }));
    return dt;
  }, buildMinimalPdf());
  const zone = page.getByTestId("dropzone");
  await zone.dispatchEvent("dragover", { dataTransfer });
  await expect(zone).toHaveAttribute("data-dragging", "true");
  await zone.dispatchEvent("drop", { dataTransfer });
  await expect(page.getByTestId("selected-file-name")).toHaveText("arrastado.pdf");
});

test("arrastar dois arquivos pede apenas um", async ({ page }) => {
  const dataTransfer = await page.evaluateHandle((pdf) => {
    const dt = new DataTransfer();
    dt.items.add(new File([pdf], "a.pdf", { type: "application/pdf" }));
    dt.items.add(new File([pdf], "b.pdf", { type: "application/pdf" }));
    return dt;
  }, buildMinimalPdf());
  await page.getByTestId("dropzone").dispatchEvent("drop", { dataTransfer });
  await expect(page.getByRole("region", { name: "Seu histórico do SIGAA" }).getByRole("alert")).toContainText("Envie apenas um arquivo");
});

test("upload é operável só com teclado", async ({ page, isMobile }) => {
  test.skip(isMobile, "teclado físico: apenas desktop");
  // Tab até o input de arquivo (visualmente oculto, mas focável).
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    if (await fileInput(page).evaluate((el) => el === document.activeElement)) break;
  }
  await expect(fileInput(page)).toBeFocused();
  // O contorno de foco aparece na área de upload.
  const outline = await page.getByTestId("dropzone").evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe("solid");

  await fileInput(page).setInputFiles(fixturePdf("sigaa-sintetico.pdf"));
  await expect(page.getByRole("button", { name: /analisar histórico/i })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText(RECOGNIZED)).toBeVisible();
});

test("título não 'salta' quando o card cresce durante o processamento (regressão)", async ({ page, isMobile }) => {
  test.skip(isMobile, "layout em duas colunas só no desktop");
  await page.setViewportSize({ width: 1366, height: 900 });
  const heading = page.getByRole("heading", { level: 1 });
  // Posição no DOCUMENTO (independe da rolagem causada pelo foco no resultado).
  const docY = () => heading.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const before = await docY();
  await fileInput(page).setInputFiles(fixturePdf("sigaa-sintetico.pdf"));
  await page.getByRole("button", { name: /analisar histórico/i }).click();
  await expect(page.getByText(RECOGNIZED)).toBeVisible();
  expect(await docY()).toBe(before);
});

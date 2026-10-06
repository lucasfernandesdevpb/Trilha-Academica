import fs from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";

export const fixturePdf = (name: string) => ({
  name,
  mimeType: "application/pdf",
  buffer: fs.readFileSync(path.resolve("tests/fixtures/pdf", name)),
});

export const fileInput = (page: Page) => page.getByLabel(/selecionar histórico/i);
export const uploadRegion = (page: Page) => page.getByRole("region", { name: "Seu histórico do SIGAA" });
/** Título da tela de conferência dos dados lidos (destino após o processamento). */
export const REVIEW_HEADING = "Dados lidos do seu histórico";

/** Espera a navegação para a conferência após o processamento. */
export async function expectReview(page: Page, timeout = 20_000) {
  await page.waitForURL(/\/analise$/, { timeout });
  await page.getByRole("heading", { level: 1, name: REVIEW_HEADING }).waitFor({ timeout });
}

/** Envia um arquivo e clica em "Analisar histórico". */
export async function analyze(page: Page, payload: { name: string; mimeType: string; buffer: Buffer }) {
  await fileInput(page).setInputFiles(payload);
  await page.getByRole("button", { name: /analisar histórico/i }).click();
}

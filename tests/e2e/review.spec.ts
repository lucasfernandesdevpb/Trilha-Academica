import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { analyze, expectReview, fixturePdf } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await analyze(page, fixturePdf("sigaa-sintetico.pdf"));
  await expectReview(page);
});

test("indicadores calculados (valores conferidos à mão no teste unitário)", async ({ page }) => {
  await expect(page.getByTestId("indicator-cra")).toContainText("7,45");
  await expect(page.getByTestId("indicator-cra")).toContainText("Oficial");
  // Oficial ≠ recálculo genérico (6,92): aviso de que o acumulado é aproximado.
  await expect(page.getByTestId("indicator-cra")).toContainText("chegamos a 6,92, e não a 7,45");
  await expect(page.getByTestId("indicator-wavg")).toContainText("6,92");
  await expect(page.getByTestId("indicator-approval")).toContainText("77,8%");
  await expect(page.getByTestId("indicator-progress")).toContainText("16%");
  await expect(page.getByTestId("indicator-trend")).toContainText("em alta");
  await expect(page.getByTestId("indicator-terms").locator("tbody tr")).toHaveCount(4);
  await expect(page.getByTestId("indicator-difficulties")).toContainText("aprovada depois");
  await expect(page.getByTestId("indicator-pace")).toContainText("19º período");
  await expect(page.getByTestId("indicator-pace")).toContainText("Estimativa");
});

test("mostra dados do aluno, do curso e carga horária", async ({ page }) => {
  await expect(page.getByText("UFEX - Universidade Federal de Exemplo").first()).toBeVisible();
  for (const text of [
    "CIÊNCIA DA COMPUTAÇÃO (BACHARELADO)",
    "Campus Exemplo",
    "Matutino",
    "Presencial",
    "2021.1 · SiSU",
    "4º (mín. 8, máx. 12)",
    "2025.1 (máximo 2027.1)",
    "1 de 4",
  ]) {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
  for (const hours of ["3.000 h", "480 h", "2.520 h"]) {
    await expect(page.locator("dd", { hasText: new RegExp(`^${hours.replace(".", "\\.")}$`) })).toBeVisible();
  }
  // Sem avisos: a soma das disciplinas cumpridas confere com o integralizado.
  await expect(page.getByText("Pontos para conferir na leitura")).toHaveCount(0);
});

const rows = (page: import("@playwright/test").Page) => page.locator('[data-testid="discipline-row"]:visible');

test("tabela/lista: seções, notas em pt-BR, situações e nome quebrado unido", async ({ page }) => {
  for (const section of ["PERÍODO 1", "PERÍODO 2", "PERÍODO 3", "PERÍODO 4"]) {
    await expect(page.locator("caption:visible, h3:visible", { hasText: section })).toBeVisible();
  }
  const row = rows(page).filter({ hasText: "TÓPICOS ESPECIAIS EM ENGENHARIA DE SOFTWARE E SISTEMAS" });
  await expect(row).toContainText("9,5");
  await expect(row).toContainText("Aprovada");
  await expect(rows(page).filter({ hasText: "ÁLGEBRA LINEAR" }).filter({ hasText: "Reprovada por frequência" })).toHaveCount(1);
  // Pendente: sem período e sem nota, exibidos como "—" (nada inventado).
  const pending = rows(page).filter({ hasText: "ESTÁGIO SUPERVISIONADO" });
  await expect(pending).toContainText("Pendente");
  await expect(pending).toContainText("—");
});

test("filtro por situação e busca sem acento", async ({ page }) => {
  await expect(rows(page)).toHaveCount(14);
  await page.getByRole("button", { name: /Reprovada por nota/ }).click();
  await expect(page.getByRole("button", { name: /Reprovada por nota/ })).toHaveAttribute("aria-pressed", "true");
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole("button", { name: /^Todas/ }).click();
  await page.getByLabel("Buscar disciplina por nome ou código").fill("algebra");
  await expect(rows(page)).toHaveCount(2);
  await page.getByLabel("Buscar disciplina por nome ou código").fill("inexistente");
  await expect(page.getByText("Nenhuma disciplina corresponde ao filtro.")).toBeVisible();
});

test("dados ficam só na aba: recarregar apaga; 'Enviar outro histórico' limpa e volta", async ({ page, isMobile }) => {
  await page.reload();
  await expect(page.getByRole("heading", { name: /nenhuma análise/i })).toBeVisible();
  await page.goto("/");
  await analyze(page, fixturePdf("sigaa-sintetico.pdf"));
  await expectReview(page);
  await page.getByRole("button", { name: /enviar outro histórico/i }).click();
  await expect(page).toHaveURL(/\/$/);
  // Navegação no cliente (sem recarregar) — prova que a sessão foi limpa, não apenas descartada pelo reload.
  if (isMobile) {
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page.getByRole("navigation", { name: /móvel/ }).getByRole("link", { name: "Minha análise" }).click();
  } else {
    await page.getByRole("navigation", { name: "Principal", exact: true }).getByRole("link", { name: "Minha análise" }).click();
  }
  await expect(page.getByRole("heading", { name: /nenhuma análise/i })).toBeVisible();
});

test("acessível (axe) em claro e escuro, sem rolagem horizontal", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  }
  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `@${width}px`).toBeLessThanOrEqual(0);
  }
});

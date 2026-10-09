import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { analyze, expectReview, fixturePdf } from "./helpers";

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on(
    "console",
    (m) => (m.type() === "error" || /Content Security Policy/i.test(m.text())) && problems.push(m.text()),
  );
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto("/");
  await analyze(page, fixturePdf("sigaa-sintetico.pdf"));
  await expectReview(page);
});

const tab = (page: import("@playwright/test").Page, name: string | RegExp) => page.getByRole("tab", { name });

test("painel: indicadores calculados (valores conferidos à mão no teste unitário)", async ({ page }) => {
  await expect(tab(page, "Panorama")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("indicator-cra")).toContainText("7,45");
  await expect(page.getByTestId("indicator-cra")).toContainText("Oficial");
  // Oficial ≠ recálculo genérico (6,92): aviso de que o acumulado é aproximado.
  await expect(page.getByTestId("indicator-cra")).toContainText("chegamos a 6,92, e não a 7,45");
  await expect(page.getByTestId("indicator-wavg")).toContainText("6,92");
  await expect(page.getByTestId("indicator-approval")).toContainText("77,8%");
  await expect(page.getByTestId("indicator-progress")).toContainText("16%");
  await expect(page.getByTestId("indicator-completed")).toContainText("8");
  await expect(page.getByTestId("chart-evolution")).toContainText("em alta");
  await expect(page.getByTestId("indicator-difficulties")).toContainText("aprovada depois");
  await expect(page.getByTestId("indicator-pace")).toContainText("19º período");
  await expect(page.getByTestId("indicator-pace")).toContainText("Estimativa");
});

test("gráficos: teclado, tooltip, tabela equivalente — sem violações de CSP", async ({ page }) => {
  const evo = page.getByTestId("chart-evolution");
  const svg = evo.getByRole("img");
  await svg.focus();
  // Foco ativa o último período com nota (2022.1); setas percorrem; anúncio para leitor de tela.
  await expect(evo.locator("[aria-live]")).toContainText(
    "2022.1: Média do período 8,4; CRA acumulado (estimativa) 6,9",
  );
  await page.keyboard.press("Home");
  await expect(evo.locator("[aria-live]")).toContainText("2021.1: Média do período 6,2");
  // Tooltip visível (posicionado via CSSOM — permitido pela CSP).
  await expect(evo.locator(".pointer-events-none.absolute")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(evo.locator(".pointer-events-none.absolute")).toHaveCount(0);

  const out = page.getByTestId("chart-outcomes");
  await out.getByRole("img").scrollIntoViewIfNeeded();
  const box = (await out.getByRole("img").boundingBox())!;
  await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2);
  await expect(out.locator("[aria-live]")).toContainText("Disciplinas");

  await out.getByRole("button", { name: "Ver tabela" }).click();
  await expect(out.getByRole("table")).toContainText("2021.1");
  await expect(out.getByRole("table")).toContainText("CH aprovada");
  await expect(out.getByRole("img")).toHaveCount(0);
  await out.getByRole("button", { name: "Ver gráfico" }).click();
  await expect(out.getByRole("img")).toBeVisible();

  // Sem SVG fora do contêiner (nada vaza do card).
  for (const id of ["chart-evolution", "chart-outcomes", "chart-distribution"]) {
    const card = (await page.getByTestId(id).boundingBox())!;
    const chart = (await page.getByTestId(id).getByRole("img").boundingBox())!;
    expect(chart.x + chart.width, id).toBeLessThanOrEqual(card.x + card.width);
  }
  expect(problems).toEqual([]);
});

test("recomendações: resumo no Painel abre a aba; nota com a conta; evidências; filtro", async ({ page }) => {
  const summary = page.getByTestId("recommendations-summary");
  await expect(summary).toContainText("Nota de desempenho: 6,4 · Regular");
  await summary.getByRole("button", { name: /Ler as observações/ }).click();
  await expect(tab(page, "Observações")).toHaveAttribute("aria-selected", "true");
  await expect(tab(page, "Observações")).toBeFocused();

  // 0,35×7,5 + 0,2×7,8 + 0,2×0 + 0,15×10 + 0,1×7,6 = 6,445 ≈ 6,4
  await expect(page.getByTestId("score-overall")).toContainText("Não é uma nota oficial");
  await expect(page.getByTestId("score-arithmetic")).toContainText("6,445 ≈ 6,4");
  await expect(page.getByTestId("score-progress")).toContainText("Estimativa");

  const cards = page.getByTestId("recommendation");
  await expect(cards).toHaveCount(5);
  await expect(cards.first()).toContainText("Ritmo abaixo do necessário para o prazo máximo");
  await expect(cards.first()).toContainText("cerca de 280 h por período");
  await expect(cards.first()).toContainText("Carga horária pendente: 2.520 h.");
  await page.getByRole("button", { name: "Ponto forte 3" }).click();
  await expect(cards).toHaveCount(3);
  expect(problems).toEqual([]);
});

test("impressão: as 4 abas saem em sequência, sem controles, tema claro e gráficos na largura do papel", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByRole("tab", { name: /Disciplinas/ }).click();
  await page.getByRole("button", { name: /Reprovada por nota/ }).click();
  await page.emulateMedia({ media: "print", colorScheme: "dark" });

  const panels = page.getByRole("tabpanel", { includeHidden: true });
  await expect(panels).toHaveCount(4);
  for (const panel of await panels.all()) await expect(panel).toBeVisible();
  for (const hidden of [
    page.getByRole("banner"),
    page.getByRole("contentinfo"),
    page.getByRole("tablist"),
    page.getByRole("button", { name: "Imprimir ou salvar PDF" }),
  ])
    await expect(hidden).toBeHidden();
  await expect(page.getByText(/Gerado pelo Trilha Acadêmica em .* Não é um documento oficial/)).toBeVisible();
  // Filtro ativo é avisado no papel.
  await expect(page.getByText(/Lista filtrada \(1 de 14\): situação “Reprovada por nota”/)).toBeVisible();
  // Tema claro mesmo com o sistema em modo escuro.
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(255, 255, 255)");
  // Gráficos redesenhados na largura de papel (texto legível), não encolhidos.
  for (const id of ["chart-evolution", "chart-outcomes", "chart-distribution"])
    await expect(page.getByTestId(id).getByRole("img")).toHaveAttribute("width", "660");
  const pdf = await page.pdf({ format: "A4", printBackground: true });
  expect(pdf.byteLength).toBeGreaterThan(20_000);
  expect(problems).toEqual([]);
});

test("mostra dados do aluno, do curso e carga horária", async ({ page }) => {
  const progress = page.getByTestId("indicator-progress");
  for (const hours of ["3.000 h", "480 h", "2.520 h"]) {
    await expect(progress.locator("dd", { hasText: new RegExp(`^${hours.replace(".", "\\.")}$`) })).toBeVisible();
  }
  await tab(page, "Dados lidos").click();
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
  // Sem avisos: a soma das disciplinas cumpridas confere com o integralizado.
  await expect(page.getByText("Alguns trechos merecem uma conferência")).toHaveCount(0);
});

const rows = (page: import("@playwright/test").Page) => page.locator('[data-testid="discipline-row"]:visible');

test("tabela/lista: seções, notas em pt-BR, situações e nome quebrado unido", async ({ page }) => {
  await tab(page, /Disciplinas/).click();
  for (const section of ["PERÍODO 1", "PERÍODO 2", "PERÍODO 3", "PERÍODO 4"]) {
    await expect(page.locator("caption:visible, h3:visible", { hasText: section })).toBeVisible();
  }
  const row = rows(page).filter({ hasText: "TÓPICOS ESPECIAIS EM ENGENHARIA DE SOFTWARE E SISTEMAS" });
  await expect(row).toContainText("9,5");
  await expect(row).toContainText("Aprovada");
  await expect(
    rows(page).filter({ hasText: "ÁLGEBRA LINEAR" }).filter({ hasText: "Reprovada por frequência" }),
  ).toHaveCount(1);
  // Pendente: sem período e sem nota, exibidos como "—" (nada inventado).
  const pending = rows(page).filter({ hasText: "ESTÁGIO SUPERVISIONADO" });
  await expect(pending).toContainText("Pendente");
  await expect(pending).toContainText("—");
});

test("filtro por situação e busca sem acento; filtros sobrevivem à troca de aba", async ({ page }) => {
  await tab(page, /Disciplinas/).click();
  await expect(rows(page)).toHaveCount(14);
  await page.getByRole("button", { name: /Reprovada por nota/ }).click();
  await expect(page.getByRole("button", { name: /Reprovada por nota/ })).toHaveAttribute("aria-pressed", "true");
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole("button", { name: /^Todas/ }).click();
  await page.getByLabel("Buscar disciplina por nome ou código").fill("algebra");
  await expect(rows(page)).toHaveCount(2);
  await page.getByLabel("Buscar disciplina por nome ou código").fill("inexistente");
  await expect(page.getByText("Nenhuma disciplina corresponde ao filtro.")).toBeVisible();
  await tab(page, "Panorama").click();
  await tab(page, /Disciplinas/).click();
  await expect(page.getByLabel("Buscar disciplina por nome ou código")).toHaveValue("inexistente");
});

test("abas pelo teclado (← → Home End)", async ({ page }) => {
  await tab(page, "Panorama").focus();
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Observações")).toBeFocused();
  await expect(tab(page, "Observações")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, /Disciplinas/)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(tab(page, "Dados lidos")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Home");
  await expect(tab(page, "Panorama")).toHaveAttribute("aria-selected", "true");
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
    await page
      .getByRole("navigation", { name: "Principal", exact: true })
      .getByRole("link", { name: "Minha análise" })
      .click();
  }
  await expect(page.getByRole("heading", { name: /nenhuma análise/i })).toBeVisible();
});

test("acessível (axe) em claro e escuro, em todas as abas e com as tabelas dos gráficos; sem rolagem horizontal", async ({
  page,
}) => {
  const axe = async (label: string) => {
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations.map((v) => `${label} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  };
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await tab(page, "Panorama").click();
    await axe(`${scheme}/painel`);
    for (const name of ["Observações", "Disciplinas", "Dados lidos"]) {
      await tab(page, new RegExp(name)).click();
      await axe(`${scheme}/${name}`);
    }
  }
  await tab(page, "Panorama").click();
  const toggles = page.getByRole("button", { name: "Ver tabela" });
  for (let n = await toggles.count(); n > 0; n--) await toggles.first().click();
  await expect(page.getByRole("button", { name: "Ver gráfico" })).toHaveCount(3);
  await axe("tabelas");
  for (const t of ["Panorama", "Observações", "Disciplinas", "Dados lidos"]) {
    await tab(page, new RegExp(t)).click();
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${t} @${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

import AxeBuilder from "@axe-core/playwright";
import { expectReview, fixturePdf } from "./helpers";
import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/analise", "/sobre", "/privacidade", "/rota-inexistente"] as const;

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
}

test("página inicial apresenta título, CTA de upload e 'Como funciona'", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page).toHaveTitle(/Trilha Acadêmica/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Uma leitura atenta do seu histórico acadêmico" }),
  ).toBeVisible();
  await expect(page.getByText(/envie o histórico que você emite no sigaa/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Como a leitura é feita" })).toBeVisible();
  await expect(page.getByText(/feito por lucas fernandes/i)).toBeVisible();
  expect(errors).toEqual([]);
});

test("navegação entre páginas (desktop)", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Principal" });
  await nav.getByRole("link", { name: "Minha análise" }).click();
  await expect(page).toHaveURL(/\/analise$/);
  await expect(nav.getByRole("link", { name: "Minha análise" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 1, name: /nenhuma análise/i })).toBeVisible();
  await page.getByRole("link", { name: "Enviar histórico" }).click();
  await expect(page).toHaveURL(/\/$/);
  await nav.getByRole("link", { name: "Privacidade" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /cuidamos dos seus dados/i })).toBeVisible();
  await nav.getByRole("link", { name: "Sobre" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Um histórico lido com calma" })).toBeVisible();
});

test("Sobre: autoria, o lugar e referências com links externos seguros", async ({ page }) => {
  await page.goto("/sobre");
  await expect(page.getByText(/feito por Lucas Fernandes/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "O lugar de onde ele vem" })).toBeVisible();
  const refs = page.getByRole("region", { name: "Referências" }).getByRole("link");
  await expect(refs).toHaveCount(4);
  for (const link of await refs.all()) {
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(link).toHaveAttribute("href", /^https:\/\//);
  }
});

test("menu móvel abre, navega, fecha e responde ao Esc", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Principal", exact: true })).toBeHidden();
  const toggle = page.getByRole("button", { name: "Abrir menu" });
  await toggle.click();
  const mobileNav = page.getByRole("navigation", { name: /móvel/ });
  await expect(mobileNav).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(mobileNav).toBeHidden();
  await expect(toggle).toBeFocused(); // foco volta ao botão
  // Tocar fora do menu fecha.
  await toggle.click();
  await expect(mobileNav).toBeVisible();
  await page.getByRole("heading", { level: 1 }).tap();
  await expect(mobileNav).toBeHidden();
  await toggle.click();
  await mobileNav.getByRole("link", { name: "Privacidade" }).click();
  await expect(page).toHaveURL(/privacidade/);
  await expect(page.getByRole("navigation", { name: /móvel/ })).toBeHidden();
});

test("rota inexistente mostra 404 amigável", async ({ page }) => {
  const res = await page.goto("/rota-inexistente");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Esta página não existe" })).toBeVisible();
  await page.getByRole("link", { name: "Voltar ao início" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("link 'Pular para o conteúdo' é o primeiro foco", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Pular para o conteúdo" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
});

for (const scheme of ["light", "dark"] as const) {
  for (const path of PAGES) {
    test(`acessibilidade (axe, ${scheme}) em ${path}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      await expectNoAxeViolations(page);
    });
  }
  test(`acessibilidade (axe, ${scheme}) nos estados de upload`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    const input = page.getByLabel(/selecionar histórico/i);
    await input.setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("x") });
    await expect(page.getByRole("region", { name: "Seu histórico do SIGAA" }).getByRole("alert")).toBeVisible();
    await expectNoAxeViolations(page);
    // Estado de erro da extração/validação.
    await input.setInputFiles(fixturePdf("outro-sistema.pdf"));
    await page.getByRole("button", { name: /analisar histórico/i }).click();
    await expect(page.getByText("Histórico de outro sistema acadêmico")).toBeVisible();
    await expectNoAxeViolations(page);
    // Conferência dos dados lidos (página com tabela, filtros e busca).
    await page.getByRole("button", { name: /escolher outro arquivo/i }).click();
    await input.setInputFiles(fixturePdf("sigaa-sintetico.pdf"));
    await page.getByRole("button", { name: /analisar histórico/i }).click();
    await expectReview(page);
    await expectNoAxeViolations(page);
  });
}

const WIDTHS = [320, 375, 414, 768, 1024, 1280, 1920];
test("sem rolagem horizontal em nenhuma largura", async ({ page, isMobile }) => {
  test.skip(isMobile, "larguras testadas explicitamente no projeto desktop");
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} @ ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("alvos de toque têm pelo menos 24px (WCAG 2.5.8)", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto("/");
  const small = await page.$$eval("a, button, label[for]", (els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        // Exceção da WCAG 2.5.8: links inline dentro de uma frase.
        const inlineInText = el.tagName === "A" && style.display === "inline";
        return (
          !inlineInText &&
          r.width > 0 &&
          style.visibility !== "hidden" &&
          !el.classList.contains("sr-only") &&
          (r.height < 24 || r.width < 24)
        );
      })
      .map((el) => el.textContent?.trim() || el.outerHTML.slice(0, 60)),
  );
  expect(small).toEqual([]);
});

test("ajuda 'Como baixar meu histórico' abre e mostra os passos", async ({ page }) => {
  await page.goto("/");
  const summary = page.getByText("Como baixar meu histórico no SIGAA?");
  await expect(page.getByText(/Ensino → Emitir Histórico/)).toBeHidden();
  await summary.click();
  await expect(page.getByText(/Ensino → Emitir Histórico/)).toBeVisible();
});

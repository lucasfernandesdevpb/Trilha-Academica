import { fixturePdf, RECOGNIZED } from "./helpers";
import { expect, test } from "@playwright/test";

test("CSP com nonce único por requisição e sem 'unsafe-inline' em scripts", async ({ request }) => {
  const nonceOf = (csp: string) => /'nonce-([^']+)'/.exec(csp)?.[1];
  const [a, b] = await Promise.all([request.get("/"), request.get("/")]);
  const cspA = a.headers()["content-security-policy"]!;
  expect(cspA).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(cspA).not.toContain("unsafe-inline");
  expect(nonceOf(cspA)).toBeTruthy();
  expect(nonceOf(cspA)).not.toBe(nonceOf(b.headers()["content-security-policy"]!));
  // Os scripts da página carregam o nonce do cabeçalho.
  const html = await a.text();
  expect(html).toContain(`nonce="${nonceOf(cspA)}"`);
});

test("nenhuma violação de CSP ou erro de console em nenhuma página", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => (m.type() === "error" || /Content Security Policy/i.test(m.text())) && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  for (const path of ["/", "/analise", "/privacidade"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  // Navegação no cliente (logo, visível em qualquer largura) também não pode gerar violações.
  await page.getByRole("link", { name: "Trilha Acadêmica" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(problems).toEqual([]);
});

test("cabeçalhos de segurança presentes", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("connect-src 'self'");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("object-src 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["referrer-policy"]).toBe("no-referrer");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("API de health-check responde sem cache", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  expect(await res.json()).toMatchObject({ status: "ok" });
  expect(res.headers()["cache-control"]).toContain("no-store");
  expect(res.headers()["content-security-policy"]).toContain("default-src 'none'");
});

test("página não carrega recursos de terceiros (ex.: fontes do Google)", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost")) external.push(r.url());
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(external).toEqual([]);
});

test("nada é gravado em armazenamento do navegador após o upload", async ({ page }) => {
  await page.goto("/");
  await page
    .getByLabel(/selecionar histórico/i)
    .setInputFiles(fixturePdf("sigaa-sintetico.pdf"));
  await page.getByRole("button", { name: /analisar histórico/i }).click();
  await expect(page.getByText(RECOGNIZED)).toBeVisible();
  const storage = await page.evaluate(() => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookies: document.cookie,
  }));
  expect(storage).toEqual({ local: 0, session: 0, cookies: "" });
});

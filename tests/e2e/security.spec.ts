import { expect, test } from "@playwright/test";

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
  const { buildMinimalPdf } = await import("../fixtures/files");
  await page
    .getByLabel(/selecionar histórico/i)
    .setInputFiles({ name: "h.pdf", mimeType: "application/pdf", buffer: Buffer.from(buildMinimalPdf()) });
  await page.getByRole("button", { name: /analisar histórico/i }).click();
  await expect(page.getByText("Arquivo recebido e validado")).toBeVisible();
  const storage = await page.evaluate(() => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookies: document.cookie,
  }));
  expect(storage).toEqual({ local: 0, session: 0, cookies: "" });
});

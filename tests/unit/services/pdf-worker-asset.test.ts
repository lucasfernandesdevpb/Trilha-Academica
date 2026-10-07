// @vitest-environment node
/**
 * O worker do pdf.js é servido como arquivo estático (public/pdfjs/), copiado de node_modules por
 * scripts/copy-pdf-worker.mjs. Este teste garante que a cópia existe, é IDÊNTICA à do pacote instalado
 * (atualizar o pdf.js sem recopiar quebraria a leitura) e é um módulo autocontido — sem importScripts
 * nem imports, que é o que o faz funcionar no Safari sob a CSP do app.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { pdfWorkerUrl } from "@/services/pdf/browser-extractor";

const require = createRequire(import.meta.url);
const pkgDir = path.dirname(require.resolve("pdfjs-dist/package.json"));
const source = path.join(pkgDir, "legacy/build/pdf.worker.min.mjs");
const copy = path.resolve("public/pdfjs/pdf.worker.min.mjs");

describe("worker estático do pdf.js", () => {
  it("o script de cópia gera public/pdfjs/pdf.worker.min.mjs idêntico ao do pacote", () => {
    execFileSync("node", ["scripts/copy-pdf-worker.mjs"]);
    expect(fs.readFileSync(copy).equals(fs.readFileSync(source))).toBe(true);
  });

  it("é um módulo autocontido: sem importScripts, sem import de outros arquivos", () => {
    const code = fs.readFileSync(copy, "utf8");
    expect(code).not.toMatch(/importScripts\s*\(/);
    expect(code).not.toMatch(/^\s*import\s[^(]/m);
    expect(code).toMatch(/export\s*\{\s*WorkerMessageHandler\s*\}/);
  });

  it("URL do worker: mesma origem, com a versão do pdf.js", () => {
    const { version } = require("pdfjs-dist/package.json") as { version: string };
    expect(pdfWorkerUrl(version)).toBe(`/pdfjs/pdf.worker.min.mjs?v=${version}`);
  });
});

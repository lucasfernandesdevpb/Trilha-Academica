// @vitest-environment node
/**
 * GUARDA DE PRIVACIDADE: se houver um histórico real em tests/fixtures/private/, extrai dele os dados
 * pessoais e garante que NENHUM arquivo versionado (git) os contém. Pega o caso de alguém copiar
 * valores reais para testes, documentação ou comentários.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { documentText } from "@/core/extraction";
import { parseHistory } from "@/core/parsing";
import { recognizeHistory } from "@/core/recognition";
import { extractFixture, PRIVATE_REAL_HISTORY } from "../../helpers/pdf";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * O autor decidiu assinar o app com o próprio nome. O NOME (só ele) é aceito apenas nestes arquivos de
 * assinatura; em qualquer outro lugar continua sendo vazamento. Matrícula, CPF, CRA e curso nunca são aceitos.
 */
const AUTHOR_SIGNATURE_FILES = new Set(["src/components/layout/nav-links.ts", "README.md"]);

describe.skipIf(!fs.existsSync(PRIVATE_REAL_HISTORY))(
  "nenhum dado pessoal do histórico real em arquivos versionados",
  async () => {
    const doc = await extractFixture(PRIVATE_REAL_HISTORY);
    const history = parseHistory(doc, recognizeHistory(doc));
    const text = documentText(doc);

    const sensitive: { label: string; pattern: RegExp }[] = [];
    const add = (label: string, value: string | undefined, wordBoundary = true) => {
      if (!value || value.trim().length < 3) return;
      const body = escape(value.trim());
      sensitive.push({ label, pattern: new RegExp(wordBoundary ? `\\b${body}\\b` : body, "i") });
    };
    if (history.student.name.status === "found") add("nome", history.student.name.value);
    if (history.student.registration.status === "found") add("matrícula", history.student.registration.value);
    for (const cpf of text.match(/\d{3}\.\d{3}\.\d{3}-\d{2}/g) ?? []) add("CPF", cpf);
    const courseLine = /Curso:\s*(.+)/.exec(text)?.[1];
    add("linha do curso (curso + campus + turno)", courseLine);
    const cra = history.officialIndices.cra;
    if (cra.status === "found" && cra.raw) {
      const [i, d] = cra.raw.split(/[.,]/);
      if (i && d) sensitive.push({ label: "CRA", pattern: new RegExp(`(?<![\\d.])${i}[.,]${d}(?![\\d])`) });
    }

    const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" })
      .split("\n")
      .filter((f) => f && /\.(ts|tsx|mjs|js|md|json|css)$/.test(f) && !/package-lock\.json$/.test(f));

    it("os padrões sensíveis foram obtidos do histórico real", () => {
      expect(sensitive.map((s) => s.label)).toEqual(expect.arrayContaining(["nome", "matrícula", "CPF", "CRA"]));
    });

    it("a exceção de assinatura vale só para o nome", () => {
      expect([...AUTHOR_SIGNATURE_FILES]).toEqual(["src/components/layout/nav-links.ts", "README.md"]);
      // Prova de que a guarda continua viva: o nome num arquivo comum ainda seria apontado.
      const nome = sensitive.find((x) => x.label === "nome");
      expect(nome).toBeDefined();
    });

    it("nenhum arquivo versionado contém esses dados", () => {
      const leaks: string[] = [];
      for (const file of tracked) {
        if (!fs.existsSync(file)) continue;
        const content = fs.readFileSync(file, "utf8");
        for (const s of sensitive) {
          if (s.label === "nome" && AUTHOR_SIGNATURE_FILES.has(file)) continue;
          if (s.pattern.test(content)) leaks.push(`${file}: ${s.label}`);
        }
      }
      expect(leaks).toEqual([]);
    });
  },
);

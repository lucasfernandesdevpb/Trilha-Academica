// @vitest-environment node
/**
 * ROBUSTEZ: documentos corrompidos de propósito (linhas removidas, duplicadas, embaralhadas, textos
 * trocados por lixo) ou são RECUSADOS com um erro controlado (AppError, que vira mensagem ao usuário),
 * ou atravessam leitura → análise → nota/recomendações sem números inválidos nem textos quebrados.
 * Qualquer outra exceção é defeito. Mutações com semente fixa
 * (reproduzíveis); a semente aparece na mensagem de falha.
 */
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { analyzeHistory } from "@/core/analysis";
import type { ExtractedDocument, TextLine } from "@/core/extraction";
import { isAppError } from "@/core/errors/app-error";
import { parseHistory } from "@/core/parsing";
import { recognizeHistory } from "@/core/recognition";
import { extractFixture, PRIVATE_REAL_HISTORY } from "../../helpers/pdf";

/** PRNG determinístico (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GARBAGE = [
  "",
  " ",
  "--",
  "---",
  "NaN",
  "Infinity",
  "-1",
  "99,99",
  "10.0.0",
  "1e309",
  "0,0",
  "∞",
  "APROVADO",
  "REP",
  "2099.9",
  "0000.0",
  "x".repeat(500),
  "Página 1 de 0",
  "CRA: abc",
  "Exigido 1e9",
  "Integralizado -50",
];

function mutate(doc: ExtractedDocument, seed: number): ExtractedDocument {
  const r = rng(seed);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const mode = seed % 5;
  const pages = doc.pages.map((page) => {
    let lines: TextLine[] = [...page.lines];
    if (mode === 0) lines = lines.filter(() => r() > 0.3); // remove ~30%
    if (mode === 1) lines = lines.flatMap((l) => (r() < 0.2 ? [l, l] : [l])); // duplica
    if (mode === 2) lines = [...lines].sort(() => r() - 0.5); // embaralha
    if (mode === 3 || mode === 4)
      lines = lines.map((l) => {
        if (r() > (mode === 3 ? 0.15 : 0.4)) return l;
        const fragments = l.fragments.map((f) => (r() < 0.5 ? { ...f, text: pick(GARBAGE) } : f));
        return { ...l, fragments, text: fragments.map((f) => f.text).join(" ") };
      });
    return { ...page, lines };
  });
  return { ...doc, pages: mode === 4 && r() < 0.3 ? pages.slice(0, Math.max(1, pages.length - 1)) : pages };
}

/**
 * Percorre o resultado inteiro: nenhum NaN/Infinity, nenhum texto com marcador perdido.
 * Trechos vindos do DOCUMENTO (nomes e códigos de disciplinas) são retirados antes da checagem:
 * se o PDF diz "NaN", o app mostra "NaN" — o defeito seria o CÓDIGO gerar esse texto.
 */
function assertSane(value: unknown, path: string, seed: number, fromDocument: readonly string[] = []): void {
  if (typeof value === "number") {
    expect(Number.isFinite(value), `semente ${seed}: ${path} = ${value}`).toBe(true);
  } else if (typeof value === "string") {
    if (/(^|\.)(title|message|explanation|basis|reason|evidence)/.test(path)) {
      const generated = fromDocument.reduce((text, piece) => text.split(piece).join("‹doc›"), value);
      expect(generated, `semente ${seed}: ${path}`).not.toMatch(/undefined|NaN|Infinity|\[object/);
    }
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => assertSane(v, `${path}[${i}]`, seed, fromDocument));
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) assertSane(v, path ? `${path}.${k}` : k, seed, fromDocument);
  }
}

const SOURCES = [
  "sigaa-sintetico.pdf",
  "sigaa-layout-alternativo.pdf",
  "sigaa-incompleto.pdf",
  "sigaa-sem-tabela.pdf",
  "outro-sistema.pdf",
  "documento-comum.pdf",
];
const ITERATIONS = 60;

describe("robustez do pipeline com documentos corrompidos", async () => {
  const docs = await Promise.all(SOURCES.map(async (f) => [f, await extractFixture(f)] as const));
  if (fs.existsSync(PRIVATE_REAL_HISTORY))
    docs.push(["histórico real (privado)", await extractFixture(PRIVATE_REAL_HISTORY)]);

  for (const [name, doc] of docs) {
    it(`${name}: ${ITERATIONS} mutações — recusa controlada ou resultado válido`, () => {
      let analyzed = 0;
      for (let seed = 1; seed <= ITERATIONS; seed++) {
        const mutated = mutate(doc, seed * 7919 + name.length);
        let result;
        try {
          const recognition = recognizeHistory(mutated);
          result = analyzeHistory(parseHistory(mutated, recognition), new Date("2026-01-01T00:00:00Z"));
        } catch (error) {
          if (isAppError(error)) continue; // recusa controlada: o usuário vê a mensagem do código
          throw new Error(`semente ${seed} em ${name}: exceção inesperada: ${(error as Error).stack}`);
        }
        analyzed += 1;
        const { history, indicators, score, recommendations } = result;
        for (const d of history.disciplines) {
          if (d.grade.status === "found") {
            expect(d.grade.value, `semente ${seed}: nota`).toBeGreaterThanOrEqual(0);
            expect(d.grade.value, `semente ${seed}: nota`).toBeLessThanOrEqual(10);
          }
        }
        for (const c of score.categories)
          if (c.score.status === "found")
            expect(c.score.value >= 0 && c.score.value <= 10, `semente ${seed}: ${c.id}`).toBe(true);
        if (indicators.courseProgress.status === "found")
          expect(indicators.courseProgress.value.value).toBeLessThanOrEqual(1);
        for (const rec of recommendations) expect(rec.evidence.length).toBeGreaterThan(0);
        const fromDocument = history.disciplines
          .flatMap((d) => [d.name, d.code, d.term].flatMap((f) => (f.status === "found" ? [String(f.value)] : [])))
          .sort((a, b) => b.length - a.length);
        assertSane({ indicators, score, recommendations }, "", seed, fromDocument);
      }
      // Os históricos SIGAA completos precisam ter mutações que ainda passam (senão o teste não testa nada).
      if (/sintetico|layout-alternativo|real/.test(name))
        expect(analyzed, `${name}: mutações analisadas`).toBeGreaterThan(ITERATIONS / 4);
    });
  }
});

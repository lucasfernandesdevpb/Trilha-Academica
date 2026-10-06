// @vitest-environment node
/**
 * Testes com um histórico REAL do SIGAA, mantido fora do Git (tests/fixtures/private/).
 * Rodam só onde o arquivo existe. As asserções NÃO contêm dados pessoais.
 */
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { isFound } from "@/core/domain";
import { documentText, pageText } from "@/core/extraction";
import { recognizeHistory } from "@/core/recognition";
import { extractFixture, PRIVATE_REAL_HISTORY } from "../../helpers/pdf";

describe.skipIf(!fs.existsSync(PRIVATE_REAL_HISTORY))("histórico real (privado)", () => {
  it("extrai todas as páginas com texto em ordem de leitura", async () => {
    const doc = await extractFixture(PRIVATE_REAL_HISTORY);
    expect(doc.pageCount).toBeGreaterThanOrEqual(2);
    expect(doc.visibleChars).toBeGreaterThan(1000);
    const text = documentText(doc);
    expect(text).toMatch(/Componente Curricular CH Tipo Ano\/Sem Turma Nota Situação/);
    // Linhas de disciplina reconstruídas: código, nome, CH, tipo, período, turma, nota, situação.
    expect(text).toMatch(/^\S+ .+ \d{2,3} [A-Z]{2} \d{4}\.\d \d{2} \d{1,2}\.\d [A-Z]/m);
    // Cada página termina com o rodapé de verificação e paginação.
    for (const page of doc.pages) expect(pageText(page)).toMatch(/Página \d+ de \d+/);
  });

  it("é reconhecido como histórico SIGAA completo e com alta confiança", async () => {
    const doc = await extractFixture(PRIVATE_REAL_HISTORY);
    const r = recognizeHistory(doc);
    expect(r.format).toBe("sigaa");
    expect(r.confidence).toBeGreaterThanOrEqual(0.9);
    expect(isFound(r.institution)).toBe(true);
    expect(isFound(r.issuedAt)).toBe(true);
    expect(r.completeness.missingPages).toEqual([]);
    expect(r.completeness.declaredTotal).toEqual({ status: "found", value: doc.pageCount });
  });

  it("removendo a última página, é detectado como incompleto", async () => {
    const doc = await extractFixture(PRIVATE_REAL_HISTORY);
    const partial = { ...doc, pageCount: doc.pageCount - 1, pages: doc.pages.slice(0, -1) };
    expect(() => recognizeHistory(partial)).toThrowError(expect.objectContaining({ code: "HISTORY_INCOMPLETE" }));
  });
});

describe.skipIf(!fs.existsSync(PRIVATE_REAL_HISTORY))(
  "histórico real (privado) — nota e recomendações (só invariantes, nenhum valor)",
  () => {
    it("nota geral disponível, categorias em 0–10, recomendações com evidência e sem marcadores perdidos", async () => {
      const { analyzeHistory } = await import("@/core/analysis");
      const { parseHistory } = await import("@/core/parsing");
      const doc = await extractFixture(PRIVATE_REAL_HISTORY);
      const r = analyzeHistory(parseHistory(doc, recognizeHistory(doc)));
      expect(r.score.overall.status).toBe("found");
      for (const c of r.score.categories) {
        if (c.score.status === "found") {
          expect(c.score.value).toBeGreaterThanOrEqual(0);
          expect(c.score.value).toBeLessThanOrEqual(10);
        }
      }
      expect(r.recommendations.length).toBeGreaterThan(0);
      for (const x of r.recommendations) {
        expect(x.evidence.length).toBeGreaterThan(0);
        expect(`${x.title} ${x.message} ${x.evidence.join(" ")}`).not.toMatch(/undefined|NaN|null|\[object/);
      }
    });
  },
);

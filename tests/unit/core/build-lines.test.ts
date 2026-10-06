import { describe, expect, it } from "vitest";
import {
  buildLines,
  countVisibleChars,
  documentText,
  foldText,
  normalizeFragmentText,
  type TextFragment,
} from "@/core/extraction";

const frag = (text: string, x: number, y: number, width = text.length * 4, height = 8): TextFragment => ({
  text,
  x,
  y,
  width,
  height,
});

describe("buildLines", () => {
  it("reordena fragmentos embaralhados em linhas de cima para baixo e da esquerda para a direita", () => {
    const lines = buildLines([
      frag("20210000001", 136, 661.5),
      frag("Nome:", 34, 647.5),
      frag("Matrícula:", 34, 661.5),
      frag("FULANO", 136, 647.5),
    ]);
    expect(lines.map((l) => l.text)).toEqual(["Matrícula: 20210000001", "Nome: FULANO"]);
  });

  it("tolera pequenas diferenças de y na mesma linha (rótulo e valor desalinhados ~1pt)", () => {
    const lines = buildLines([frag("Reconhecimento:", 34, 525.5), frag("Portaria 153", 136, 526.4)]);
    expect(lines).toHaveLength(1);
  });

  it("separa linhas próximas mas distintas (≥ metade da altura da fonte)", () => {
    const lines = buildLines([frag("A", 34, 100), frag("B", 34, 104.5)]);
    expect(lines.map((l) => l.text)).toEqual(["B", "A"]);
  });

  it("mantém em linhas separadas um rótulo e um valor grande logo abaixo (caso do CRA)", () => {
    const lines = buildLines([frag("CRA:", 379, 408.6), frag("7.32", 464, 390.3, 35, 18)]);
    expect(lines.map((l) => l.text)).toEqual(["CRA:", "7.32"]);
  });

  it("insere espaço só quando há distância entre fragmentos", () => {
    const glued = buildLines([frag("Pági", 10, 50, 16), frag("na", 26, 50, 8)]);
    const spaced = buildLines([frag("Página", 10, 50, 24), frag("1", 50, 50, 4)]);
    expect(glued[0]!.text).toBe("Página");
    expect(spaced[0]!.text).toBe("Página 1");
  });

  it("descarta fragmentos vazios, normaliza Unicode (NFC) e espaços", () => {
    const decomposed = "Situação"; // "Situação" decomposto
    const lines = buildLines([frag("   ", 10, 10), frag(`  ${decomposed}   final `, 10, 30)]);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.text).toBe("Situação final");
    expect(lines[0]!.text).toBe(lines[0]!.text.normalize("NFC"));
  });

  it("trata altura zero sem dividir por zero", () => {
    expect(buildLines([frag("x", 0, 0, 0, 0), frag("y", 5, 0, 0, 0)])[0]!.text).toBe("x y");
  });

  it("retorna lista vazia para entrada vazia", () => expect(buildLines([])).toEqual([]));

  it("preserva os fragmentos com coordenadas para o parser", () => {
    const [line] = buildLines([frag("60", 360, 100), frag("EX0101", 34, 100)]);
    expect(line!.fragments.map((f) => f.x)).toEqual([34, 360]);
  });
});

describe("utilitários de texto", () => {
  it("countVisibleChars ignora espaços", () => {
    expect(countVisibleChars(buildLines([frag("a b", 0, 10), frag("cd", 0, 30)]))).toBe(4);
  });
  it("foldText remove acentos e caixa", () => expect(foldText("SITUAÇÃO Histórico")).toBe("situacao historico"));
  it("normalizeFragmentText colapsa espaços", () => expect(normalizeFragmentText(" a \n b ")).toBe("a b"));
  it("documentText junta páginas", () => {
    const page = (n: number, text: string) => ({
      number: n,
      width: 1,
      height: 1,
      lines: buildLines([frag(text, 0, 0)]),
    });
    expect(documentText({ pageCount: 2, pages: [page(1, "um"), page(2, "dois")], info: {}, visibleChars: 5 })).toBe(
      "um\n\ndois",
    );
  });
});

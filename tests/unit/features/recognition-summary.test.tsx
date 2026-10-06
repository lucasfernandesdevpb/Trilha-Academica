import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { found, missing } from "@/core/domain";
import type { RecognitionResult } from "@/core/recognition";
import { confidenceLabel, RecognitionSummary } from "@/features/upload/components/recognition-summary";

const base: RecognitionResult = {
  format: "sigaa",
  confidence: 0.93,
  matchedSignals: [],
  institution: found("UFEX - Universidade Federal de Exemplo"),
  issuedAt: found("01/03/2026"),
  completeness: { declaredTotal: found(3), missingPages: [] },
};

describe("RecognitionSummary", () => {
  it("mostra os dados reconhecidos", () => {
    render(<RecognitionSummary recognition={base} pageCount={3} />);
    const s = screen.getByTestId("recognition-summary");
    expect(s).toHaveTextContent("UFEX - Universidade Federal de Exemplo");
    expect(s).toHaveTextContent("3 de 3 — completo");
    expect(s).toHaveTextContent("Alta (93%)");
  });
  it("sinaliza dados não encontrados em vez de inventar", () => {
    render(
      <RecognitionSummary
        recognition={{ ...base, institution: missing(), issuedAt: missing(), completeness: { declaredTotal: missing(), missingPages: [] } }}
        pageCount={2}
      />,
    );
    expect(screen.getAllByText("não encontrado")).toHaveLength(2);
    expect(screen.getByText("2 (sem numeração no rodapé)")).toBeInTheDocument();
  });
});

describe("confidenceLabel", () => {
  it.each([
    [1, "Alta"],
    [0.75, "Alta"],
    [0.74, "Média"],
    [0.5, "Média"],
    [0.49, "Baixa"],
  ])("%d → %s", (c, label) => expect(confidenceLabel(c)).toBe(label));
});

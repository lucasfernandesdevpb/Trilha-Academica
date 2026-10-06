import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { computeIndicators } from "@/core/analysis";
import { IndicatorsSection } from "@/features/analysis/indicators/indicators-section";
import { disc, makeHistory } from "../../helpers/history";

describe("<IndicatorsSection> — estados indisponíveis e vazios", () => {
  it("sem carga horária: CRA, média ponderada e progresso indisponíveis COM o motivo; nada inventado", () => {
    const i = computeIndicators(makeHistory([disc("approved", { grade: 8, term: "2021.1" }), disc("approved", { grade: 6, term: "2021.2" })]));
    render(<IndicatorsSection indicators={i} />);
    expect(screen.getByTestId("indicator-cra")).toHaveTextContent(/Não disponível: o histórico não informa o CRA nem a carga horária/);
    expect(screen.getByTestId("indicator-wavg")).toHaveTextContent("Não disponível");
    expect(screen.getByTestId("indicator-progress")).toHaveTextContent("Não disponível");
    expect(screen.getByTestId("indicator-approval")).toHaveTextContent("100,0%");
    expect(screen.getByTestId("indicator-trend")).toHaveTextContent("Tendência não calculada: são necessários ao menos 3 períodos com notas.");
    expect(screen.getByTestId("indicator-pace")).toHaveTextContent("Ritmo não estimado");
    expect(screen.getByTestId("indicator-difficulties")).toHaveTextContent("Nenhuma reprovação no histórico.");
    expect(screen.queryByTestId("indicator-drops")).not.toBeInTheDocument();
  });

  it("histórico vazio de notas: taxas indisponíveis, listas vazias com mensagem", () => {
    const i = computeIndicators(makeHistory([disc("pending", { hours: 60 })]));
    render(<IndicatorsSection indicators={i} />);
    expect(screen.getByTestId("indicator-approval")).toHaveTextContent("Não disponível: nenhuma disciplina com resultado final.");
    expect(screen.getByText("Nenhuma nota final no histórico.")).toBeInTheDocument();
    expect(screen.getByTestId("indicator-counts")).toHaveTextContent(/Pendentes listadas\s*1/);
  });

  it("quedas e procedências exibidas", () => {
    const i = computeIndicators(
      makeHistory(
        [
          disc("approved", { grade: 9, hours: 60, term: "2021.1" }),
          disc("approved", { grade: 6, hours: 60, term: "2021.2" }),
          disc("failed_grade", { grade: 2, hours: 60, term: "2022.1" }),
          disc("approved", { grade: 7, hours: 60, term: "2022.2" }),
        ],
        { required: 3000, completed: 180, pending: 2820, period: { current: 4, min: 8, max: 12 } },
      ),
    );
    render(<IndicatorsSection indicators={i} />);
    expect(screen.getByTestId("indicator-drops")).toHaveTextContent("Queda de 3,0 pontos na média de 2021.1 para 2021.2 e mais 1 queda significativa.");
    expect(screen.getByTestId("indicator-cra")).toHaveTextContent("Estimativa");
    expect(screen.getByTestId("indicator-progress")).toHaveTextContent("6%");
    expect(screen.getByTestId("indicator-pace")).toHaveTextContent("Estimativa");
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { computeIndicators } from "@/core/analysis";
import { DistributionChart, EvolutionChart, OutcomesChart } from "@/features/dashboard/charts";
import { Insights } from "@/features/dashboard/insights";
import {
  binLabel,
  buildEvolution,
  buildOutcomes,
  modalBin,
  progressParts,
  totalGraded,
} from "@/features/dashboard/model";
import { Overview } from "@/features/dashboard/overview";
import { disc, makeHistory } from "../../helpers/history";

const Dashboard = ({ i }: { i: ReturnType<typeof computeIndicators> }) => (
  <>
    <Overview indicators={i} />
    <EvolutionChart indicators={i} />
    <OutcomesChart indicators={i} />
    <DistributionChart indicators={i} />
    <Insights indicators={i} />
  </>
);

const fourTerms = () =>
  computeIndicators(
    makeHistory(
      [
        disc("approved", { grade: 9, hours: 60, term: "2021.1", code: "A1" }),
        disc("approved", { grade: 6, hours: 60, term: "2021.2", code: "A2" }),
        disc("failed_grade", { grade: 2, hours: 60, term: "2022.1", code: "A3" }),
        disc("locked", { hours: 60, term: "2022.1", code: "A4" }),
        disc("approved", { grade: 7, hours: 60, term: "2022.2", code: "A3" }),
        disc("in_progress", { hours: 60, term: "2023.1", code: "A5" }),
      ],
      { required: 3000, completed: 180, pending: 2820, period: { current: 4, min: 8, max: 12 } },
    ),
  );

describe("modelo do painel", () => {
  it("evolução só com períodos com nota; resultados sem períodos vazios", () => {
    const i = fourTerms();
    expect(buildEvolution(i.byTerm)).toEqual({
      terms: ["2021.1", "2021.2", "2022.1", "2022.2"],
      average: [9, 6, 2, 7],
      cumulative: [9, 7.5, 5.67, 6],
    });
    expect(buildOutcomes(i.byTerm)).toEqual({
      terms: ["2021.1", "2021.2", "2022.1", "2022.2"],
      approved: [1, 1, 0, 1],
      failed: [0, 0, 1, 0],
      locked: [0, 0, 1, 0],
      approvedHours: [60, 60, 0, 60],
    });
  });

  it("faixas: rótulo, total, moda (empate → faixa mais alta), sem notas → null", () => {
    const bins = [
      { from: 0, to: 1, count: 2 },
      { from: 7, to: 8, count: 2 },
      { from: 9, to: 10, count: 1 },
    ];
    expect(binLabel(bins[1]!)).toBe("7–8");
    expect(totalGraded(bins)).toBe(5);
    expect(modalBin(bins)).toEqual(bins[1]);
    expect(modalBin([{ from: 0, to: 1, count: 0 }])).toBeNull();
  });

  it("progresso: partes oficiais; pendente deduzido quando ausente; sem exigida → null", () => {
    expect(progressParts(fourTerms())).toEqual({ required: 3000, completed: 180, pending: 2820 });
    const noPending = computeIndicators(
      makeHistory([disc("approved", { grade: 8, hours: 60 })], { required: 600, completed: 60 }),
    );
    expect(progressParts(noPending)).toEqual({ required: 600, completed: 60, pending: 540 });
    expect(progressParts(computeIndicators(makeHistory([disc("approved", { grade: 8 })])))).toBeNull();
  });
});

describe("<Painel> — dados completos", () => {
  it("visão geral: CRA estimado rotulado, médias, progresso com medidor, KPIs", () => {
    render(<Dashboard i={fourTerms()} />);
    const cra = screen.getByTestId("indicator-cra");
    expect(cra).toHaveTextContent("Estimativa");
    expect(cra).toHaveTextContent("Pode diferir do oficial");
    expect(screen.getByTestId("indicator-wavg")).toHaveTextContent("6,00");
    expect(screen.getByTestId("indicator-avg")).toHaveTextContent("6,00");
    const progress = screen.getByTestId("indicator-progress");
    expect(progress).toHaveTextContent("6%");
    expect(within(progress).getByRole("meter")).toHaveAttribute("aria-valuenow", "6");
    expect(progress).toHaveTextContent(/Pendente\s*2.820 h/);
    expect(screen.getByTestId("indicator-approval")).toHaveTextContent("75,0%");
    expect(screen.getByTestId("indicator-completed")).toHaveTextContent(/Componentes concluídos\s*3/);
    expect(screen.getByTestId("indicator-failures")).toHaveTextContent("1 por nota · 0 por frequência");
    expect(screen.getByTestId("indicator-pending")).toHaveTextContent("1 em andamento");
  });

  it("gráficos: descrições factuais, legenda nos multisséries, maior queda nas notas", () => {
    render(<Dashboard i={fourTerms()} />);
    const evo = screen.getByTestId("chart-evolution");
    expect(evo).toHaveTextContent("Maior queda: 4,0 pontos (de 2021.2 para 2022.1).");
    expect(within(evo).getByRole("list", { name: "Legenda" })).toHaveTextContent("CRA acumulado (estimativa)");
    expect(screen.getByTestId("chart-outcomes")).toHaveTextContent(
      "3 aprovações, 1 reprovação e 1 trancamento no total.",
    );
    const dist = screen.getByTestId("chart-distribution");
    expect(dist).toHaveTextContent(/4 notas finais; a faixa mais frequente é/);
    expect(within(dist).queryByRole("list", { name: "Legenda" })).not.toBeInTheDocument();
  });

  it("todo gráfico tem tabela equivalente com os mesmos valores", async () => {
    const user = userEvent.setup();
    render(<Dashboard i={fourTerms()} />);
    const evo = screen.getByTestId("chart-evolution");
    await user.click(within(evo).getByRole("button", { name: "Ver tabela" }));
    const rows = within(within(evo).getByRole("table")).getAllByRole("row");
    expect(rows.map((r) => r.textContent)).toEqual([
      "PeríodoMédia do períodoCRA acumulado (estimativa)",
      "2021.19,09,00",
      "2021.26,07,50",
      "2022.12,05,67",
      "2022.27,06,00",
    ]);
    const out = screen.getByTestId("chart-outcomes");
    await user.click(within(out).getByRole("button", { name: "Ver tabela" }));
    expect(within(out).getByRole("table")).toHaveTextContent("2022.10110 h");
  });

  it("destaques: dificuldades e ritmo (estimativa)", () => {
    render(<Dashboard i={fourTerms()} />);
    expect(screen.getByTestId("indicator-difficulties")).toHaveTextContent(
      "1 reprovação em 2 tentativas · aprovada depois",
    );
    expect(screen.getByTestId("indicator-pace")).toHaveTextContent("Estimativa");
  });
});

describe("<Painel> — dados insuficientes (nada inventado)", () => {
  it("sem carga horária: CRA, médias ponderadas e progresso indisponíveis COM motivo", () => {
    const i = computeIndicators(
      makeHistory([disc("approved", { grade: 8, term: "2021.1" }), disc("approved", { grade: 6, term: "2021.2" })]),
    );
    render(<Dashboard i={i} />);
    expect(screen.getByTestId("indicator-cra")).toHaveTextContent(
      /Não disponível: o histórico não informa o CRA nem a carga horária/,
    );
    expect(screen.getByTestId("indicator-wavg")).toHaveTextContent("Não disponível");
    expect(screen.getByTestId("indicator-avg")).toHaveTextContent("7,00");
    expect(screen.getByTestId("indicator-progress")).toHaveTextContent("Não disponível");
    expect(screen.getByTestId("indicator-pace")).toHaveTextContent("Ritmo não estimado");
    expect(screen.getByTestId("indicator-difficulties")).toHaveTextContent("Nenhuma reprovação no histórico.");
    expect(screen.getByTestId("chart-evolution")).toHaveTextContent(
      "Tendência não calculada: são necessários ao menos 3 períodos com notas.",
    );
  });

  it("sem notas: gráficos mostram estado vazio explicativo (sem eixos vazios)", () => {
    const i = computeIndicators(makeHistory([disc("pending", { hours: 60 })]));
    render(<Dashboard i={i} />);
    expect(screen.getByTestId("indicator-approval")).toHaveTextContent(
      "Não disponível: nenhuma disciplina com resultado final.",
    );
    expect(screen.getAllByText("Sem dados para o gráfico")).toHaveLength(3);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByTestId("chart-distribution")).toHaveTextContent("Nenhuma nota final no histórico.");
    expect(screen.getByTestId("indicator-pending")).toHaveTextContent("1 disciplina pendente listada");
  });
});

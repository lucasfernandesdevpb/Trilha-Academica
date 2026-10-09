import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { analyzeHistory } from "@/core/analysis";
import type { Recommendation } from "@/core/domain";
import { HistoryReview } from "@/features/analysis/history-review/history-review";
import { RecommendationsList } from "@/features/recommendations/recommendations-list";
import { ScorePanel } from "@/features/recommendations/score-panel";
import { AnalysisSessionProvider } from "@/features/session/analysis-session";
import { disc, makeHistory } from "../../helpers/history";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/analise" }));

const g = (grade: number, term: string) => disc("approved", { grade, hours: 60, term });

describe("<ScorePanel>", () => {
  it("nota, faixa, aviso de não oficial e a conta exata com renormalização", () => {
    // (0,35×7 + 0,2×10 + 0,15×10 + 0,1×8) = 6,750 ÷ 0,80 ≈ 8,4 (sem prazos → sem ritmo)
    const { score } = analyzeHistory(makeHistory([g(6, "2021.1"), g(7, "2021.2"), g(8, "2022.1")]));
    render(<ScorePanel score={score} />);
    const overall = screen.getByTestId("score-overall");
    expect(overall).toHaveTextContent("8,4/ 10");
    expect(overall).toHaveTextContent("Bom");
    expect(overall).toHaveTextContent("Não é uma nota oficial");
    expect(overall).toHaveTextContent("Calculada com 80% dos pesos");
    const math = within(screen.getByTestId("score-arithmetic"))
      .getAllByRole("row")
      .map((r) => r.textContent);
    expect(math).toEqual([
      "Desempenho nas notas0,35 × 7,0 = 2,450",
      "Aprovação0,20 × 10,0 = 2,000",
      "Evolução0,15 × 10,0 = 1,500",
      "Regularidade0,10 × 8,0 = 0,800",
      "Soma ÷ 0,806,750 ÷ 0,80 ≈ 8,4",
    ]);
    // categoria sem dados: motivo explícito, sem medidor
    const pace = screen.getByTestId("score-progress");
    expect(pace).toHaveTextContent("Não disponível");
    expect(pace).toHaveTextContent("Motivo: o histórico não informa o período atual.");
    expect(within(pace).queryByRole("meter")).not.toBeInTheDocument();
    // desempenho veio do CRA estimado → selo de estimativa
    expect(screen.getByTestId("score-performance")).toHaveTextContent("Estimativa");
    expect(within(screen.getByTestId("score-approval")).getByRole("meter")).toHaveAttribute("aria-valuenow", "100");
  });

  it("nota geral indisponível mostra o motivo e nenhuma conta", () => {
    const { score } = analyzeHistory(makeHistory([disc("pending")]));
    render(<ScorePanel score={score} />);
    expect(screen.getByTestId("score-overall")).toHaveTextContent("Não disponível: sem notas finais no histórico");
    expect(screen.queryByTestId("score-arithmetic")).not.toBeInTheDocument();
  });
});

const rec = (id: string, kind: Recommendation["kind"], priority: Recommendation["priority"]): Recommendation => ({
  id,
  kind,
  priority,
  title: `Título ${id}`,
  message: `Mensagem ${id}`,
  evidence: [`Evidência ${id}`],
});

describe("<RecommendationsList>", () => {
  it("tipo e prioridade em texto, evidências visíveis, filtro por tipo com aria-pressed", async () => {
    const user = userEvent.setup();
    render(
      <RecommendationsList
        items={[rec("a", "attention", "high"), rec("b", "strength", "low"), rec("c", "strength", "low")]}
      />,
    );
    const cards = screen.getAllByTestId("recommendation");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("Ponto de atenção · Prioridade alta");
    expect(cards[0]).toHaveTextContent("Com base no seu históricoEvidência a");
    expect(screen.getByRole("button", { name: "Todas 3" })).toHaveAttribute("aria-pressed", "true");
    // só os tipos presentes viram filtro
    expect(screen.queryByRole("button", { name: /Organização/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ponto forte 2" }));
    expect(screen.getAllByTestId("recommendation")).toHaveLength(2);
    expect(screen.getByText("2 observações exibidas")).toBeInTheDocument();
  });

  it("vazio: mensagem explicativa, sem filtros", () => {
    render(<RecommendationsList items={[]} />);
    expect(screen.getByText("Nenhuma observação específica")).toBeInTheDocument();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });
});

describe("Painel → Recomendações", () => {
  it("o resumo no Painel abre a aba de recomendações", async () => {
    const user = userEvent.setup();
    const history = makeHistory([g(6, "2021.1"), g(7, "2021.2"), g(8, "2022.1")]);
    const r = analyzeHistory(history);
    render(
      <AnalysisSessionProvider>
        <HistoryReview
          history={history}
          indicators={r.indicators}
          score={r.score}
          recommendations={r.recommendations}
        />
      </AnalysisSessionProvider>,
    );
    const summary = screen.getByTestId("recommendations-summary");
    expect(summary).toHaveTextContent("Nota de desempenho: 8,4 · Bom");
    expect(summary).toHaveTextContent(`${r.recommendations.length} observações`);
    await user.click(within(summary).getByRole("button", { name: /Ler as observações/ }));
    expect(screen.getByRole("tab", { name: "Observações" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("score-overall")).toBeVisible();
  });
});

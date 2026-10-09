import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { missing, type AcademicHistory } from "@/core/domain";
import { analyzeHistory } from "@/core/analysis";
import { parseHistory } from "@/core/parsing";
import { recognizeHistory } from "@/core/recognition";
import { HistoryReview } from "@/features/analysis/history-review/history-review";
import {
  countByStatus,
  filterDisciplines,
  groupBySection,
  hasReadingIssues,
} from "@/features/analysis/history-review/view-model";
import { AnalysisSessionProvider } from "@/features/session/analysis-session";
import { SIGAA_MINIMAL_DOC } from "../../helpers/documents";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/analise" }));

const base: AcademicHistory = parseHistory(SIGAA_MINIMAL_DOC, recognizeHistory(SIGAA_MINIMAL_DOC));

const renderReview = (history: AcademicHistory = base) => {
  const r = analyzeHistory(history);
  return render(
    <AnalysisSessionProvider>
      <HistoryReview history={history} indicators={r.indicators} score={r.score} recommendations={r.recommendations} />
    </AnalysisSessionProvider>,
  );
};

describe("view-model da conferência", () => {
  it("conta por situação na ordem canônica, só as presentes", () => {
    expect(countByStatus(base.disciplines)).toEqual([
      { status: "approved", label: "Aprovada", count: 2 },
      { status: "failed_grade", label: "Reprovada por nota", count: 1 },
    ]);
  });
  it("agrupa por seção preservando a ordem; sem seção vira 'Disciplinas'", () => {
    expect(groupBySection(base.disciplines).map((g) => [g.title, g.disciplines.length])).toEqual([["PERÍODO 1", 3]]);
    const noSection = base.disciplines.map((d) => ({ ...d, section: missing<string>() }));
    expect(groupBySection(noSection)[0]!.title).toBe("Disciplinas");
  });
  it("filtra por situação e busca por código/nome ignorando acentos", () => {
    expect(filterDisciplines(base.disciplines, { status: "failed_grade", query: "" })).toHaveLength(1);
    expect(filterDisciplines(base.disciplines, { status: "all", query: "x0003" })).toHaveLength(1);
    expect(filterDisciplines(base.disciplines, { status: "all", query: "DISCÍPLINA" })).toHaveLength(3);
    expect(filterDisciplines(base.disciplines, { status: "approved", query: "disciplina b" })).toHaveLength(0);
  });
  it("hasReadingIssues", () => {
    expect(hasReadingIssues(base)).toBe(false);
    expect(hasReadingIssues({ ...base, warnings: ["x"] })).toBe(true);
    expect(hasReadingIssues({ ...base, stats: { ...base.stats, skippedRows: 1 } })).toBe(true);
  });
});

describe("<HistoryReview>", () => {
  it("cabeçalho com instituição, emissão, páginas, disciplinas e confiança", () => {
    renderReview();
    expect(screen.getByRole("heading", { level: 1, name: "Sua análise acadêmica" })).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Seções da análise" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Panorama" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Disciplinas (3)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "O percurso, período a período" })).toBeInTheDocument();
    expect(screen.getByText("UFEX - Universidade Federal de Exemplo")).toBeInTheDocument();
    expect(
      screen.getByText(/Histórico emitido em 01\/03\/2026 · 1 página · 3 componentes curriculares lidos/),
    ).toBeInTheDocument();
  });

  it("CRA oficial com as casas decimais como impresso (não arredonda o oficial)", () => {
    renderReview({
      ...base,
      officialIndices: { cra: { status: "found", value: 7.4521, raw: "7.4521" }, others: {}, craRule: missing() },
    });
    const tile = screen.getByTestId("indicator-cra");
    expect(tile).toHaveTextContent("7,4521");
    expect(tile).toHaveTextContent("Oficial");
  });

  it("sem CRA: estimativa claramente rotulada, com a fórmula; outros índices separados", () => {
    renderReview({ ...base, officialIndices: { cra: missing(), others: { IRA: 6.8 }, craRule: missing() } });
    const tile = screen.getByTestId("indicator-cra");
    expect(tile).toHaveTextContent("Estimativa");
    expect(tile).toHaveTextContent("O histórico não informa o CRA");
    expect(tile).toHaveTextContent("Σ(nota × carga horária)");
    expect(tile).not.toHaveTextContent("Oficial");
    expect(screen.getByText("Outros índices informados no histórico: IRA 6,80")).toBeInTheDocument();
  });

  it("CRA oficial ≠ recálculo: avisa que o acumulado por período é aproximado", () => {
    renderReview({
      ...base,
      officialIndices: { cra: { status: "found", value: 7.5, raw: "7.50" }, others: {}, craRule: missing() },
    });
    expect(screen.getByTestId("indicator-cra")).toHaveTextContent(/chegamos a 6,00, e não a 7,50/);
  });

  it("campos ausentes aparecem como 'não encontrado'", async () => {
    renderReview();
    await userEvent.setup().click(screen.getByRole("tab", { name: "Dados lidos" }));
    const card = screen.getByRole("heading", { name: "Aluno e curso" }).closest("div")!;
    expect(within(card).getAllByText("não encontrado").length).toBeGreaterThan(5);
  });

  it("avisos da leitura aparecem quando existem", () => {
    renderReview({
      ...base,
      warnings: ["1 linha(s) da tabela de disciplinas não puderam ser lidas e foram ignoradas."],
    });
    expect(screen.getByText("Alguns trechos merecem uma conferência")).toBeInTheDocument();
    expect(screen.getByText(/1 linha\(s\)/)).toBeInTheDocument();
  });

  it("equivalências listadas quando existem", async () => {
    renderReview({
      ...base,
      equivalences: [{ fulfilledCode: "A1", fulfilledName: "DISCIPLINA A", viaCode: "B2", viaName: "DISCIPLINA B" }],
    });
    await userEvent.setup().click(screen.getByRole("tab", { name: "Dados lidos" }));
    expect(screen.getByRole("heading", { name: "Equivalências" })).toBeInTheDocument();
    expect(screen.getByText(/cumprida por/)).toBeInTheDocument();
  });

  it("filtros de situação com aria-pressed e mensagem quando nada corresponde", async () => {
    const user = userEvent.setup();
    renderReview();
    await user.click(screen.getByRole("tab", { name: /Disciplinas/ }));
    const reprovadas = screen.getByRole("button", { name: /Reprovada por nota\s*1/ });
    await user.click(reprovadas);
    expect(reprovadas).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByTestId("discipline-row")).toHaveLength(2); // 1 na lista (celular) + 1 na tabela
    await user.type(screen.getByLabelText("Buscar disciplina por nome ou código"), "zzz");
    expect(screen.getByText("Nenhuma disciplina corresponde ao filtro.")).toBeInTheDocument();
  });

  it("'Imprimir ou salvar PDF' chama a impressão do navegador; cabeçalho de impressão avisa que não é oficial", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    renderReview();
    await userEvent.setup().click(screen.getByRole("button", { name: "Imprimir ou salvar PDF" }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Não é um documento oficial/)).toHaveClass("hidden", "print:block");
    print.mockRestore();
  });

  it("'Enviar outro histórico' limpa e volta ao início", async () => {
    const user = userEvent.setup();
    renderReview();
    await user.click(screen.getByRole("button", { name: /enviar outro histórico/i }));
    expect(push).toHaveBeenCalledWith("/");
  });
});

describe("<AnalysisView>", () => {
  it("sem dados → estado vazio com CTA de envio", async () => {
    const { AnalysisView } = await import("@/features/analysis/analysis-view");
    render(
      <AnalysisSessionProvider>
        <AnalysisView />
      </AnalysisSessionProvider>,
    );
    expect(screen.getByRole("heading", { name: /nenhuma análise/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /enviar histórico/i })).toHaveAttribute("href", "/");
  });
});

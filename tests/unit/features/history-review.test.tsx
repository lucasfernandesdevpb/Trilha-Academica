import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { missing, type AcademicHistory } from "@/core/domain";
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

const renderReview = (history: AcademicHistory = base) =>
  render(
    <AnalysisSessionProvider>
      <HistoryReview history={history} />
    </AnalysisSessionProvider>,
  );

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
    expect(screen.getByRole("heading", { level: 1, name: "Dados lidos do seu histórico" })).toBeInTheDocument();
    expect(screen.getByText("UFEX - Universidade Federal de Exemplo")).toBeInTheDocument();
    expect(screen.getByText(/Emitido em 01\/03\/2026 · 1 página · 3 disciplinas identificadas/)).toBeInTheDocument();
  });

  it("CRA oficial com as casas decimais do documento", () => {
    renderReview({ ...base, officialIndices: { cra: { status: "found", value: 6.8, raw: "6.80" }, others: {} } });
    expect(screen.getByTestId("official-cra")).toHaveTextContent("6,80");
  });

  it("sem CRA: não apresenta valor como oficial; mostra outros índices separados", () => {
    renderReview({ ...base, officialIndices: { cra: missing(), others: { IRA: 6.8 } } });
    expect(screen.getByTestId("official-cra")).toHaveTextContent("não foi encontrado");
    expect(screen.getByText("Outros índices: IRA 6,80")).toBeInTheDocument();
  });

  it("campos ausentes aparecem como 'não encontrado'", () => {
    renderReview();
    const card = screen.getByRole("heading", { name: "Aluno e curso" }).parentElement!;
    expect(within(card).getAllByText("não encontrado").length).toBeGreaterThan(5);
  });

  it("avisos da leitura aparecem quando existem", () => {
    renderReview({ ...base, warnings: ["1 linha(s) da tabela de disciplinas não puderam ser lidas e foram ignoradas."] });
    expect(screen.getByText("Pontos para conferir na leitura")).toBeInTheDocument();
    expect(screen.getByText(/1 linha\(s\)/)).toBeInTheDocument();
  });

  it("equivalências listadas quando existem", () => {
    renderReview({
      ...base,
      equivalences: [{ fulfilledCode: "A1", fulfilledName: "DISCIPLINA A", viaCode: "B2", viaName: "DISCIPLINA B" }],
    });
    expect(screen.getByRole("heading", { name: "Equivalências" })).toBeInTheDocument();
    expect(screen.getByText(/cumprida por/)).toBeInTheDocument();
  });

  it("filtros de situação com aria-pressed e mensagem quando nada corresponde", async () => {
    const user = userEvent.setup();
    renderReview();
    const reprovadas = screen.getByRole("button", { name: /Reprovada por nota\s*1/ });
    await user.click(reprovadas);
    expect(reprovadas).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByTestId("discipline-row")).toHaveLength(2); // 1 na lista (celular) + 1 na tabela
    await user.type(screen.getByLabelText("Buscar disciplina por nome ou código"), "zzz");
    expect(screen.getByText("Nenhuma disciplina corresponde ao filtro.")).toBeInTheDocument();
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

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/core/errors";
import { AnalysisSessionProvider } from "@/features/session/analysis-session";
import { UploadPanel } from "@/features/upload";
import { createLocalHistoryProcessor, type HistoryProcessor } from "@/services/processing";
import { buildMinimalPdf, NOT_A_PDF_CONTENT } from "../../fixtures/files";
import { fakeExtractor, SIGAA_MINIMAL_DOC, SIGAA_NO_TABLE_DOC } from "../../helpers/documents";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));

const pdf = (content = buildMinimalPdf(), name = "historico.pdf", type = "application/pdf") =>
  new File([content], name, { type });

const okProcessor = () => createLocalHistoryProcessor({ extractor: fakeExtractor(SIGAA_MINIMAL_DOC) });

function setup(processor: HistoryProcessor = okProcessor()) {
  const user = userEvent.setup({ applyAccept: false });
  render(
    <AnalysisSessionProvider>
      <UploadPanel processor={processor} />
    </AnalysisSessionProvider>,
  );
  const input = () => screen.getByLabelText(/selecionar histórico/i) as HTMLInputElement;
  return { user, input };
}

beforeEach(() => push.mockReset());

describe("UploadPanel", () => {
  it("mostra a área de upload inicialmente", () => {
    setup();
    expect(screen.getByText(/arraste o pdf para cá/i)).toBeInTheDocument();
    expect(screen.getByText(/somente pdf, até 10 mb/i)).toBeInTheDocument();
  });

  it("fluxo feliz: seleciona, analisa (5 etapas) e abre a análise", async () => {
    const { user, input } = setup();
    await user.upload(input(), pdf());
    expect(screen.getByTestId("selected-file-name")).toHaveTextContent("historico.pdf");
    const analyze = screen.getByRole("button", { name: /analisar histórico/i });
    expect(analyze).toHaveFocus();
    await user.click(analyze);
    expect(await screen.findByText("Análise concluída")).toBeInTheDocument();
    for (const stage of [
      "Recebendo o arquivo",
      "Lendo o PDF",
      "Conferindo o documento",
      "Organizando os dados acadêmicos",
      "Preparando a leitura do percurso",
    ]) {
      expect(screen.getByText(stage).closest("li")).toHaveAttribute("data-status", "done");
    }
    expect(screen.queryByRole("button", { name: /cancelar/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /ver análise/i })).toHaveAttribute("href", "/analise");
    expect(screen.getByText(/3 componentes curriculares lidos/)).toBeInTheDocument();
    expect(push).toHaveBeenCalledWith("/analise");
  });

  it("histórico reconhecido mas sem tabela legível → mensagem específica", async () => {
    const { user, input } = setup(createLocalHistoryProcessor({ extractor: fakeExtractor(SIGAA_NO_TABLE_DOC) }));
    await user.upload(input(), pdf());
    await user.click(screen.getByRole("button", { name: /analisar histórico/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não conseguimos ler as disciplinas");
    expect(screen.getByText("Organizando os dados acadêmicos").closest("li")).toHaveAttribute("data-status", "error");
  });

  it("rejeita formato errado imediatamente, com mensagem clara", async () => {
    const { user, input } = setup();
    await user.upload(input(), new File(["x"], "foto.png", { type: "image/png" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/formato não suportado/i);
    expect(input()).toHaveAttribute("aria-describedby", expect.stringContaining(" "));
  });

  it("rejeita PDF falso durante o processamento e oferece trocar arquivo", async () => {
    const { user, input } = setup();
    await user.upload(input(), pdf(NOT_A_PDF_CONTENT));
    await user.click(screen.getByRole("button", { name: /analisar histórico/i }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/não é um pdf válido/i);
    expect(screen.queryByRole("button", { name: /tentar novamente/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /escolher outro arquivo/i }));
    expect(screen.getByText(/arraste o pdf para cá/i)).toBeInTheDocument();
  });

  it("oferece 'Tentar novamente' para erros transitórios", async () => {
    let calls = 0;
    const flaky: HistoryProcessor = {
      process: async (file) => {
        calls += 1;
        return calls === 1
          ? { status: "failed", failedAt: "upload", error: new AppError("UNEXPECTED"), context: { file } }
          : { status: "incomplete", stoppedAt: "extraction", context: { file } };
      },
    };
    const { user, input } = setup(flaky);
    await user.upload(input(), pdf());
    await user.click(screen.getByRole("button", { name: /analisar histórico/i }));
    await user.click(await screen.findByRole("button", { name: /tentar novamente/i }));
    expect(await screen.findByText("Arquivo processado")).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("permite remover o arquivo selecionado", async () => {
    const { user, input } = setup();
    await user.upload(input(), pdf());
    await user.click(screen.getByRole("button", { name: /remover arquivo/i }));
    expect(screen.getByText(/arraste o pdf para cá/i)).toBeInTheDocument();
  });

  it("permite cancelar durante o processamento e volta ao arquivo selecionado", async () => {
    const slow = createLocalHistoryProcessor({
      extractor: fakeExtractor(SIGAA_MINIMAL_DOC),
      minStageDurationMs: 5_000,
    });
    const { user, input } = setup(slow);
    await user.upload(input(), pdf());
    await user.click(screen.getByRole("button", { name: /analisar histórico/i }));
    expect(screen.queryByRole("button", { name: /remover arquivo/i })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: /cancelar/i }));
    await waitFor(() => expect(screen.getByRole("button", { name: /analisar histórico/i })).toBeInTheDocument());
  });

  it("navega para o dashboard quando o pipeline completa com resultado", async () => {
    const complete: HistoryProcessor = {
      process: async (file) => ({
        status: "completed",
        context: { file, result: { generatedAt: "x" } as never },
      }),
    };
    const { user, input } = setup(complete);
    await user.upload(input(), pdf());
    await user.click(screen.getByRole("button", { name: /analisar histórico/i }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/analise"));
  });

  it("duplo clique em 'Analisar' processa apenas uma vez (regressão)", async () => {
    let calls = 0;
    const counting: HistoryProcessor = {
      process: async (file) => {
        calls += 1;
        await new Promise((r) => setTimeout(r, 50));
        return { status: "incomplete", stoppedAt: "extraction", context: { file } };
      },
    };
    const { user, input } = setup(counting);
    await user.upload(input(), pdf());
    const button = screen.getByRole("button", { name: /analisar histórico/i });
    button.click();
    button.click();
    expect(await screen.findByText("Arquivo processado")).toBeInTheDocument();
    expect(calls).toBe(1);
  });

  it("mostra erro claro quando a extração falha (ex.: PDF protegido)", async () => {
    const { AppError } = await import("@/core/errors");
    const { user, input } = setup(
      createLocalHistoryProcessor({ extractor: fakeExtractor(new AppError("PDF_ENCRYPTED")) }),
    );
    await user.upload(input(), pdf());
    await user.click(screen.getByRole("button", { name: /analisar histórico/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O PDF está protegido por senha");
    expect(screen.getByText("Lendo o PDF").closest("li")).toHaveAttribute("data-status", "error");
    expect(screen.getByText("Conferindo o documento").closest("li")).toHaveAttribute("data-status", "skipped");
  });

  it("oferece 'Tentar novamente' quando a leitura excede o tempo", async () => {
    const { AppError } = await import("@/core/errors");
    const { user, input } = setup(
      createLocalHistoryProcessor({ extractor: fakeExtractor(new AppError("PDF_TIMEOUT")) }),
    );
    await user.upload(input(), pdf());
    await user.click(screen.getByRole("button", { name: /analisar histórico/i }));
    expect(await screen.findByRole("button", { name: /tentar novamente/i })).toBeInTheDocument();
  });

  it("pré-carrega o leitor de PDF ao selecionar o arquivo", async () => {
    let warmed = 0;
    const { user, input } = setup(
      createLocalHistoryProcessor({ extractor: fakeExtractor(SIGAA_MINIMAL_DOC), warmUp: () => (warmed += 1) }),
    );
    await user.upload(input(), pdf());
    expect(warmed).toBe(1);
  });
});

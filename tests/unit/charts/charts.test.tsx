import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ChartFrame } from "@/components/charts/chart-frame";
import { ColumnChart } from "@/components/charts/column-chart";
import { LineChart } from "@/components/charts/line-chart";
import { Meter } from "@/components/charts/meter";
import { Tabs } from "@/components/ui/tabs";

const fmt = (v: number) => v.toFixed(1).replace(".", ",");

describe("<LineChart>", () => {
  const props = {
    categories: ["2021.1", "2021.2", "2022.1"],
    format: fmt,
    ariaLabel: "Evolução",
    bounds: [0, 10] as const,
    series: [
      { id: "a", label: "Média", color: "series-1" as const, values: [6, null, 8] },
      { id: "b", label: "Estimativa", color: "series-2" as const, values: [6, 6.5, 7], dashed: true },
    ],
  };

  it("é UMA parada de Tab; foco ativa o último ponto; setas/Home/End/Esc navegam e anunciam", async () => {
    const user = userEvent.setup();
    const { container } = render(<LineChart {...props} />);
    const svg = screen.getByRole("img", { name: "Evolução" });
    expect(svg).toHaveAttribute("tabindex", "0");
    await user.tab();
    expect(svg).toHaveFocus();
    const live = container.querySelector("[aria-live]")!;
    expect(live).toHaveTextContent("2022.1: Média 8,0; Estimativa 7,0");
    await user.keyboard("{ArrowLeft}");
    // período sem valor na série "Média": não interpola, só mostra a que existe
    expect(live).toHaveTextContent("2021.2: Estimativa 6,5");
    expect(live).not.toHaveTextContent("Média");
    await user.keyboard("{Home}");
    expect(live).toHaveTextContent("2021.1:");
    await user.keyboard("{ArrowLeft}");
    expect(live).toHaveTextContent("2021.1:"); // não passa do início
    await user.keyboard("{End}");
    expect(live).toHaveTextContent("2022.1:");
    await user.keyboard("{Escape}");
    expect(live).toBeEmptyDOMElement();
  });

  it("linha interrompida em valores ausentes; só a série estimada é tracejada", () => {
    const { container } = render(<LineChart {...props} />);
    const paths = container.querySelectorAll("path");
    expect(paths).toHaveLength(2);
    expect(paths[0]!.getAttribute("d")!.match(/M/g)).toHaveLength(2); // dois trechos, sem ligar o buraco
    expect(paths[0]).not.toHaveAttribute("stroke-dasharray");
    expect(paths[1]).toHaveAttribute("stroke-dasharray");
    // pontos isolados recebem marcador
    expect(container.querySelectorAll("circle").length).toBeGreaterThanOrEqual(3);
  });

  it("hover mostra tooltip com o valor; sair limpa", () => {
    const { container } = render(<LineChart {...props} />);
    const svg = screen.getByRole("img");
    fireEvent.pointerMove(svg, { clientX: 10 });
    expect(container.querySelector("[aria-live]")).toHaveTextContent("2021.1");
    fireEvent.pointerLeave(svg);
    expect(container.querySelector("[aria-live]")).toBeEmptyDOMElement();
  });
});

describe("<ColumnChart>", () => {
  it("empilhada: tooltip com cada série + total; segmentos zero não desenhados", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ColumnChart
        categories={["2021.1", "2021.2"]}
        format={(v) => String(v)}
        ariaLabel="Resultados"
        totalLabel="Disciplinas"
        series={[
          { id: "a", label: "Aprovações", color: "series-1", values: [3, 2] },
          { id: "f", label: "Reprovações", color: "series-2", values: [1, 0] },
        ]}
      />,
    );
    // 2 segmentos na 1ª coluna + 1 na 2ª
    expect(container.querySelectorAll("svg rect, svg path")).toHaveLength(3);
    await user.tab();
    expect(container.querySelector("[aria-live]")).toHaveTextContent(
      "2021.2: Aprovações 2; Reprovações 0; Disciplinas 2",
    );
  });

  it("série única com valores no topo (sem tooltip de total)", () => {
    const { container } = render(
      <ColumnChart
        categories={["0–1", "1–2"]}
        format={(v) => String(v)}
        ariaLabel="Distribuição"
        showTotals
        series={[{ id: "n", label: "Notas", color: "series-1", values: [4, 0] }]}
      />,
    );
    // rótulos centrados = valores no topo + categorias; coluna zero não ganha "0"
    const centered = [...container.querySelectorAll('text[text-anchor="middle"]')].map((t) => t.textContent);
    expect(centered).toEqual(["4", "0–1", "1–2"]);
  });
});

describe("<ChartFrame>", () => {
  it("alterna gráfico ↔ tabela (aria-pressed); legenda só com ≥ 2 séries", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ChartFrame
        title="Título"
        legend={[
          { label: "A", color: "series-1", kind: "line" },
          { label: "B", color: "series-2", kind: "dashed" },
        ]}
        table={{ columns: ["Período", "Valor"], numeric: [1], rows: [["2021.1", "7,0"]] }}
      >
        <p>gráfico</p>
      </ChartFrame>,
    );
    expect(screen.getByRole("list", { name: "Legenda" })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Ver tabela" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Ver gráfico" })).toHaveAttribute("aria-pressed", "true");
    const table = screen.getByRole("table", { name: "Título" });
    expect(within(table).getByRole("columnheader", { name: "Valor" })).toHaveClass("text-right");
    expect(within(table).getByText("7,0")).toBeInTheDocument();
    expect(screen.queryByText("gráfico")).not.toBeInTheDocument();

    rerender(
      <ChartFrame
        title="Única"
        legend={[{ label: "A", color: "series-1", kind: "rect" }]}
        table={{ columns: ["x"], rows: [] }}
      >
        <p>g</p>
      </ChartFrame>,
    );
    expect(screen.queryByRole("list", { name: "Legenda" })).not.toBeInTheDocument();
  });
});

describe("<Meter> e <Tabs>", () => {
  it("medidor expõe o valor e limita a 0–100", () => {
    render(<Meter value={1.4} label="Progresso" />);
    expect(screen.getByRole("meter", { name: "Progresso" })).toHaveAttribute("aria-valuenow", "100");
  });

  it("abas: ← → Home End ativam e focam; painéis inativos ficam ocultos", async () => {
    const user = userEvent.setup();
    render(
      <Tabs
        label="Seções"
        items={[
          { id: "a", label: "Um", content: <p>conteúdo 1</p> },
          { id: "b", label: "Dois", content: <p>conteúdo 2</p> },
          { id: "c", label: "Três", content: <p>conteúdo 3</p> },
        ]}
      />,
    );
    const [um, dois, tres] = screen.getAllByRole("tab");
    expect(um).toHaveAttribute("aria-selected", "true");
    expect(dois).toHaveAttribute("tabindex", "-1");
    expect(screen.getByText("conteúdo 2").closest("[role=tabpanel]")).not.toBeVisible();
    await user.click(um!);
    await user.keyboard("{ArrowRight}");
    expect(dois).toHaveFocus();
    expect(dois).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("conteúdo 2")).toBeVisible();
    await user.keyboard("{End}");
    expect(tres).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(um).toHaveFocus(); // circular
    await user.keyboard("{ArrowLeft}{Home}");
    expect(um).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName("Um");
  });
});

describe("impressão", () => {
  it("o gráfico é redesenhado na largura de papel ao imprimir e volta depois", async () => {
    const { act } = await import("@testing-library/react");
    const { PRINT_WIDTH } = await import("@/components/charts/use-element-width");
    render(
      <LineChart
        categories={["a", "b"]}
        format={fmt}
        ariaLabel="G"
        series={[{ id: "s", label: "S", color: "series-1", values: [1, 2] }]}
      />,
    );
    const svg = screen.getByRole("img");
    const screenWidth = svg.getAttribute("width");
    act(() => void window.dispatchEvent(new Event("beforeprint")));
    expect(svg).toHaveAttribute("width", String(PRINT_WIDTH));
    expect(svg.getAttribute("viewBox")).toMatch(new RegExp(`^0 0 ${PRINT_WIDTH} `));
    act(() => void window.dispatchEvent(new Event("afterprint")));
    expect(svg).toHaveAttribute("width", screenWidth);
  });

  it("abas: título de impressão por aba, que pode ser desligado", () => {
    render(
      <Tabs
        label="S"
        items={[
          { id: "a", label: "Com título", content: <p>1</p> },
          { id: "b", label: "Sem título", content: <p>2</p>, printTitle: false },
        ]}
      />,
    );
    const titles = [...document.querySelectorAll("[role=tabpanel] > p.print\\:block")].map((p) => p.textContent);
    expect(titles).toEqual(["Com título"]);
  });
});

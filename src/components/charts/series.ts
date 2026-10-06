/** Cores das séries (classes literais para o Tailwind gerar). Ordem fixa, nunca reciclada. */
export type SeriesColor = "series-1" | "series-2" | "series-3";

export const SERIES_CLASSES: Record<SeriesColor, { stroke: string; fill: string; bg: string; border: string }> = {
  "series-1": { stroke: "stroke-series-1", fill: "fill-series-1", bg: "bg-series-1", border: "border-series-1" },
  "series-2": { stroke: "stroke-series-2", fill: "fill-series-2", bg: "bg-series-2", border: "border-series-2" },
  "series-3": { stroke: "stroke-series-3", fill: "fill-series-3", bg: "bg-series-3", border: "border-series-3" },
};

/** Como a série aparece na legenda/tooltip: traço (linha), traço interrompido (estimativa) ou bloco (barra). */
export type SeriesKind = "line" | "dashed" | "rect";

export interface LegendItem {
  readonly label: string;
  readonly color: SeriesColor;
  readonly kind: SeriesKind;
}

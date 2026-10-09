"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { ChartTooltip } from "./chart-tooltip";
import { bandCenters, labelStride, linearScale, niceTicks } from "./scale";
import { SERIES_CLASSES, type SeriesColor } from "./series";
import { useChartNavigation } from "./use-chart-navigation";
import { useElementWidth } from "./use-element-width";

export interface ColumnSeries {
  readonly id: string;
  readonly label: string;
  readonly color: SeriesColor;
  readonly values: readonly number[];
}

interface ColumnChartProps {
  readonly categories: readonly string[];
  /** 1 série = colunas simples; 2+ = empilhadas (parte do todo). */
  readonly series: readonly ColumnSeries[];
  readonly format: (v: number) => string;
  readonly ariaLabel: string;
  /** Valor no topo de cada coluna (só para série única — nunca um número em cada segmento). */
  readonly showTotals?: boolean;
  /** Rótulo do total no tooltip de colunas empilhadas. */
  readonly totalLabel?: string;
  readonly height?: number;
}

const M = { top: 18, right: 8, bottom: 28, left: 30 };
const MAX_BAR = 24;
const GAP = 2;
const RADIUS = 4;

/** Retângulo com cantos superiores arredondados (ponta de dados), base reta. */
function topRoundedRect(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

/**
 * Colunas (simples ou empilhadas) em SVG. Barras ≤ 24 px com ponta arredondada de 4 px e base
 * reta; 2 px de superfície entre segmentos; grade fina; a coluna inteira é o alvo do hover.
 */
export function ColumnChart({
  categories,
  series,
  format,
  ariaLabel,
  showTotals = false,
  totalLabel = "Total",
  height = 200,
}: ColumnChartProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = height;
  const { centers, band } = useMemo(
    () => bandCenters(categories.length, [M.left, M.left + plotW]),
    [categories.length, plotW],
  );
  const nav = useChartNavigation(categories.length, centers);

  const totals = categories.map((_, i) => series.reduce((s, ser) => s + (ser.values[i] ?? 0), 0));
  const { ticks, domain } = niceTicks(0, Math.max(1, ...totals), 4, true);
  const y = linearScale(domain, [M.top + plotH, M.top]);
  const barW = Math.max(4, Math.min(MAX_BAR, band * 0.6));
  const stride = labelStride(categories.length, band, 46);
  const active = nav.active;
  const stacked = series.length > 1;

  const tooltipRows =
    active === null
      ? []
      : [
          ...series.map((s) => ({
            label: s.label,
            value: format(s.values[active] ?? 0),
            color: s.color,
            kind: "rect" as const,
          })),
          ...(stacked ? [{ label: totalLabel, value: format(totals[active] ?? 0) }] : []),
        ];

  return (
    <div ref={ref} className="relative w-full">
      {width > 0 ? (
        <svg
          width={width}
          height={M.top + plotH + M.bottom}
          viewBox={`0 0 ${width} ${M.top + plotH + M.bottom}`}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          className="block touch-pan-y rounded-md outline-none print:h-auto print:w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          {...nav.handlers}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={M.left}
                x2={M.left + plotW}
                y1={y(t)}
                y2={y(t)}
                className={t === 0 ? "stroke-border-strong" : "stroke-border"}
                strokeWidth={1}
              />
              <text
                x={M.left - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-text-muted text-[11px] tabular-nums"
              >
                {format(t)}
              </text>
            </g>
          ))}
          {categories.map((c, i) => {
            const x = centers[i]! - barW / 2;
            let base = y(0);
            const visibleSegments = series.filter((s) => (s.values[i] ?? 0) > 0);
            return (
              <g key={c} className={cn("transition-opacity", active !== null && active !== i && "opacity-55")}>
                {series.map((s) => {
                  const v = s.values[i] ?? 0;
                  if (v <= 0) return null;
                  // O intervalo de 2 px sai do segmento de CIMA: o topo da pilha continua exato.
                  const gap = base < y(0) ? GAP : 0;
                  const segH = Math.max(1, y(0) - y(v) - gap);
                  const segY = base - gap - segH;
                  base = segY;
                  const isTop = visibleSegments.at(-1)?.id === s.id;
                  return isTop ? (
                    <path
                      key={s.id}
                      d={topRoundedRect(x, segY, barW, segH, RADIUS)}
                      className={SERIES_CLASSES[s.color].fill}
                    />
                  ) : (
                    <rect
                      key={s.id}
                      x={x}
                      y={segY}
                      width={barW}
                      height={segH}
                      className={SERIES_CLASSES[s.color].fill}
                    />
                  );
                })}
                {showTotals && !stacked && (totals[i] ?? 0) > 0 ? (
                  <text
                    x={centers[i]}
                    y={base - 5}
                    textAnchor="middle"
                    className="fill-text-muted text-[11px] tabular-nums"
                  >
                    {format(totals[i]!)}
                  </text>
                ) : null}
                {i % stride === 0 || i === categories.length - 1 ? (
                  <text
                    x={centers[i]}
                    y={M.top + plotH + 18}
                    textAnchor="middle"
                    className="fill-text-muted text-[11px] tabular-nums"
                  >
                    {c}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      ) : (
        <svg width="100%" height={M.top + plotH + M.bottom} aria-hidden className="block" />
      )}
      {active !== null ? (
        <ChartTooltip
          x={centers[active]!}
          y={M.top + 8}
          containerWidth={width}
          title={categories[active]!}
          rows={tooltipRows}
        />
      ) : null}
      <p aria-live="polite" className="sr-only">
        {active !== null ? `${categories[active]}: ${tooltipRows.map((r) => `${r.label} ${r.value}`).join("; ")}` : ""}
      </p>
    </div>
  );
}

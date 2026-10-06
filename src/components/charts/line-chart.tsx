"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { ChartTooltip } from "./chart-tooltip";
import { bandCenters, labelStride, linearScale, niceTicks } from "./scale";
import { SERIES_CLASSES, type SeriesColor } from "./series";
import { useChartNavigation } from "./use-chart-navigation";
import { useElementWidth } from "./use-element-width";

export interface LineSeries {
  readonly id: string;
  readonly label: string;
  readonly color: SeriesColor;
  /** `null` = sem valor nesta categoria (a linha é interrompida, nunca interpolada). */
  readonly values: readonly (number | null)[];
  /** Traço interrompido: usado SÓ para séries estimadas (convenção de "projeção"). */
  readonly dashed?: boolean;
}

interface LineChartProps {
  readonly categories: readonly string[];
  readonly series: readonly LineSeries[];
  /** Limites absolutos do eixo Y (ex.: notas 0–10). O domínio exibido se ajusta aos dados dentro deles. */
  readonly bounds?: readonly [number, number];
  readonly format: (v: number) => string;
  /** Descrição curta para leitores de tela (o gráfico é uma única parada de Tab). */
  readonly ariaLabel: string;
  readonly height?: number;
}

const M = { top: 12, right: 52, bottom: 28, left: 34 };
const END_LABEL_MIN_GAP = 14;
/** Altura estimada do tooltip (título + linhas), para posicioná-lo na metade de baixo. */
const TOOLTIP_EST_HEIGHT = (rows: number) => 30 + rows * 20;

/**
 * Gráfico de linhas em SVG (pixels reais). Especificações da skill de dataviz:
 * linhas de 2 px com junções arredondadas, grade fina e sólida, marcadores ≥ 8 px com
 * anel na cor da superfície, rótulos diretos só nas pontas (e só se não colidirem).
 */
export function LineChart({ categories, series, bounds, format, ariaLabel, height = 240 }: LineChartProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = height;

  const { centers, band } = useMemo(
    () => bandCenters(categories.length, [M.left, M.left + plotW]),
    [categories.length, plotW],
  );
  const nav = useChartNavigation(categories.length, centers);

  const values = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const dataMin = values.length ? Math.min(...values) : 0;
  const dataMax = values.length ? Math.max(...values) : 1;
  const lo = bounds ? Math.max(bounds[0], Math.floor(dataMin) - 1) : dataMin;
  const hi = bounds ? Math.min(bounds[1], Math.ceil(dataMax) + 1) : dataMax;
  const { ticks, domain } = niceTicks(lo, hi, 4);
  const y = linearScale(domain, [M.top + plotH, M.top]);

  const paths = series.map((s) => {
    let d = "";
    let pen = false;
    s.values.forEach((v, i) => {
      if (v === null) return void (pen = false);
      d += `${pen ? "L" : "M"}${centers[i]!.toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  });

  // Rótulos diretos nas pontas — omitidos se colidirem (legenda + tooltip carregam a informação).
  const ends = series.map((s) => {
    for (let i = s.values.length - 1; i >= 0; i--) if (s.values[i] !== null) return { i, v: s.values[i]! };
    return null;
  });
  const endYs = ends
    .filter(Boolean)
    .map((e) => y(e!.v))
    .sort((a, b) => a - b);
  const endLabelsFit = endYs.every((yy, k) => k === 0 || yy - endYs[k - 1]! >= END_LABEL_MIN_GAP);

  const stride = labelStride(categories.length, band, 46);
  const active = nav.active;
  const activeRows =
    active === null
      ? []
      : series.flatMap((s) => {
          const v = s.values[active];
          return v === null || v === undefined
            ? []
            : [
                {
                  label: s.label,
                  value: format(v),
                  color: s.color,
                  kind: s.dashed ? ("dashed" as const) : ("line" as const),
                },
              ];
        });
  const activeY =
    active === null
      ? 0
      : Math.min(...series.map((s) => ((s.values[active] ?? null) === null ? Infinity : y(s.values[active]!))));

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
          className="block touch-pan-y rounded-lg outline-none print:h-auto print:w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          {...nav.handlers}
        >
          {/* Grade horizontal + rótulos do eixo Y */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={M.left + plotW} y1={y(t)} y2={y(t)} className="stroke-border" strokeWidth={1} />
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
          {/* Rótulos do eixo X (espaçados para não colidirem) */}
          {categories.map((c, i) =>
            i % stride === 0 || i === categories.length - 1 ? (
              <text
                key={c}
                x={centers[i]}
                y={M.top + plotH + 18}
                textAnchor="middle"
                className="fill-text-muted text-[11px] tabular-nums"
              >
                {c}
              </text>
            ) : null,
          )}
          {/* Crosshair */}
          {active !== null ? (
            <line
              x1={centers[active]}
              x2={centers[active]}
              y1={M.top}
              y2={M.top + plotH}
              className="stroke-border-strong"
              strokeWidth={1}
            />
          ) : null}
          {/* Linhas */}
          {series.map((s, k) => (
            <path
              key={s.id}
              d={paths[k]}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={s.dashed ? "5 4" : undefined}
              className={SERIES_CLASSES[s.color].stroke}
            />
          ))}
          {/* Pontos isolados (vizinhos ausentes) ficam visíveis como marcadores */}
          {series.map((s) =>
            s.values.map((v, i) =>
              v !== null && (s.values[i - 1] ?? null) === null && (s.values[i + 1] ?? null) === null ? (
                <circle
                  key={`${s.id}-iso-${i}`}
                  cx={centers[i]}
                  cy={y(v)}
                  r={4}
                  strokeWidth={2}
                  className={cn(SERIES_CLASSES[s.color].fill, "stroke-surface")}
                />
              ) : null,
            ),
          )}
          {/* Pontas: marcador + rótulo direto */}
          {series.map((s, k) => {
            const end = ends[k];
            if (!end) return null;
            return (
              <g key={`${s.id}-end`}>
                <circle
                  cx={centers[end.i]}
                  cy={y(end.v)}
                  r={4}
                  strokeWidth={2}
                  className={cn(SERIES_CLASSES[s.color].fill, "stroke-surface")}
                />
                {endLabelsFit ? (
                  <text
                    x={centers[end.i]! + 9}
                    y={y(end.v)}
                    dy="0.32em"
                    className="fill-text text-[11px] font-semibold tabular-nums"
                  >
                    {format(end.v)}
                  </text>
                ) : null}
              </g>
            );
          })}
          {/* Marcadores do ponto ativo */}
          {active !== null
            ? series.map((s) => {
                const v = s.values[active];
                return v === null || v === undefined ? null : (
                  <circle
                    key={`${s.id}-active`}
                    cx={centers[active]}
                    cy={y(v)}
                    r={5}
                    strokeWidth={2}
                    className={cn(SERIES_CLASSES[s.color].fill, "stroke-surface")}
                  />
                );
              })
            : null}
        </svg>
      ) : (
        <svg width="100%" height={M.top + plotH + M.bottom} aria-hidden className="block" />
      )}
      {active !== null && activeRows.length > 0 ? (
        // Tooltip na metade do gráfico OPOSTA ao ponto ativo: nunca cobre o ponto que está sendo lido.
        <ChartTooltip
          x={centers[active]!}
          y={activeY < M.top + plotH / 2 ? M.top + plotH - TOOLTIP_EST_HEIGHT(activeRows.length) : M.top + 8}
          containerWidth={width}
          title={categories[active]!}
          rows={activeRows}
        />
      ) : null}
      <p aria-live="polite" className="sr-only">
        {active !== null
          ? `${categories[active]}: ${activeRows.map((r) => `${r.label} ${r.value}`).join("; ") || "sem valores"}`
          : ""}
      </p>
    </div>
  );
}

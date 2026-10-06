import type { SeriesColor, SeriesKind } from "./series";
import { SeriesKey } from "./series-key";

export interface TooltipRow {
  readonly label: string;
  readonly value: string;
  readonly color?: SeriesColor;
  readonly kind?: SeriesKind;
}

interface ChartTooltipProps {
  /** Posição (px) do ponto de ancoragem dentro do contêiner do gráfico. */
  readonly x: number;
  readonly y: number;
  readonly containerWidth: number;
  readonly title: string;
  readonly rows: readonly TooltipRow[];
}

const TOOLTIP_WIDTH = 232;

/**
 * Tooltip: o VALOR em destaque, o nome da série em segundo plano, chave em traço.
 * Só realça; todo valor também está na tabela. Fica dentro do contêiner (sem vazar).
 */
export function ChartTooltip({ x, y, containerWidth, title, rows }: ChartTooltipProps) {
  const left = Math.min(Math.max(8, x + 12), Math.max(8, containerWidth - TOOLTIP_WIDTH - 8));
  const flip = x + 12 + TOOLTIP_WIDTH > containerWidth;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-10 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-card"
      style={{ left: flip ? Math.max(8, x - TOOLTIP_WIDTH - 12) : left, top: Math.max(0, y - 8), width: TOOLTIP_WIDTH }}
    >
      <p className="mb-1 font-medium text-text-muted">{title}</p>
      <ul className="flex flex-col gap-1">
        {rows.map((row) => (
          <li key={row.label} className="flex items-start gap-2">
            {row.color ? (
              <span className="mt-1.5 flex shrink-0">
                <SeriesKey color={row.color} kind={row.kind ?? "line"} />
              </span>
            ) : null}
            <span className="font-semibold tabular-nums text-text">{row.value}</span>
            <span className="min-w-0 text-text-muted">{row.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

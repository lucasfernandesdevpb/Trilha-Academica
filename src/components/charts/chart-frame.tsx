"use client";

import { Table2, ChartColumnBig } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { LegendItem } from "./series";
import { SeriesKey } from "./series-key";

export interface ChartTable {
  readonly columns: readonly string[];
  readonly rows: readonly (readonly ReactNode[])[];
  /** Colunas numéricas (alinhadas à direita). */
  readonly numeric?: readonly number[];
}

interface ChartFrameProps {
  title: string;
  description?: ReactNode;
  legend?: readonly LegendItem[];
  table: ChartTable;
  notes?: ReactNode;
  children: ReactNode;
  testId?: string;
  className?: string;
}

/**
 * Moldura de todo gráfico: título, descrição, legenda (≥ 2 séries), o gráfico e o
 * "gêmeo" em tabela (acessibilidade: nenhum valor depende só da cor ou do hover).
 */
export function ChartFrame({ title, description, legend, table, notes, children, testId, className }: ChartFrameProps) {
  const [asTable, setAsTable] = useState(false);
  const titleId = useId();
  return (
    <Card className={cn("flex min-w-0 flex-col gap-3 p-4 sm:p-5", className)} data-testid={testId}>
      <figure aria-labelledby={titleId} className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={titleId} className="font-semibold text-text">
              {title}
            </h3>
            {description ? <p className="mt-0.5 text-sm text-text-muted">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={() => setAsTable((v) => !v)}
            aria-pressed={asTable}
            className="print:hidden inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-text-muted hover:bg-surface-muted hover:text-text sm:min-h-9 sm:min-w-0"
          >
            {asTable ? <ChartColumnBig aria-hidden className="size-4" /> : <Table2 aria-hidden className="size-4" />}
            {/* No celular só o ícone (o nome acessível continua completo) para não espremer o título. */}
            <span className="sr-only sm:not-sr-only">{asTable ? "Ver gráfico" : "Ver tabela"}</span>
          </button>
        </div>

        {legend && legend.length >= 2 && !asTable ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted" aria-label="Legenda">
            {legend.map((item) => (
              <li key={item.label} className="flex items-center gap-1.5">
                <SeriesKey color={item.color} kind={item.kind} />
                {item.label}
              </li>
            ))}
          </ul>
        ) : null}

        {asTable ? (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`Tabela: ${title}`}>
            <table className="w-full text-sm">
              <caption className="sr-only">{title}</caption>
              <thead>
                <tr className="border-b border-border text-xs text-text-muted">
                  {table.columns.map((c, i) => (
                    <th
                      key={c}
                      scope="col"
                      className={cn("px-2 py-2 font-medium first:pl-0", table.numeric?.includes(i) && "text-right")}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, r) => (
                  <tr key={r} className="border-b border-border last:border-0">
                    {row.map((cell, i) =>
                      i === 0 ? (
                        <th key={i} scope="row" className="py-2 pr-2 text-left font-medium text-text">
                          {cell}
                        </th>
                      ) : (
                        <td
                          key={i}
                          className={cn("px-2 py-2 tabular-nums text-text", table.numeric?.includes(i) && "text-right")}
                        >
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
        {notes ? <figcaption className="text-xs text-text-muted">{notes}</figcaption> : null}
      </figure>
    </Card>
  );
}

"use client";

import { ChartFrame } from "@/components/charts/chart-frame";
import { ColumnChart } from "@/components/charts/column-chart";
import { LineChart } from "@/components/charts/line-chart";
import { EmptyState } from "@/components/ui/empty-state";
import type { Indicators } from "@/core/domain";
import { describeTrend, points } from "@/features/analysis/indicators/descriptions";
import { formatDecimal, formatHours, plural } from "@/lib/format";
import { ChartNoAxesColumn } from "lucide-react";
import { binLabel, buildEvolution, buildOutcomes, modalBin, totalGraded } from "./model";

const grade = (v: number) => formatDecimal(v, 1);
const int = (v: number) => String(Math.round(v));
const DASH = "—";

function NoData({ text }: { text: string }) {
  return (
    <div className="rounded-md border border-dashed border-border-strong">
      <EmptyState icon={ChartNoAxesColumn} title="Sem dados para o gráfico" description={text} />
    </div>
  );
}

/** Evolução das médias por período + CRA acumulado ESTIMADO (tracejado). Mesmo eixo: ambos são notas 0–10. */
export function EvolutionChart({ indicators }: { indicators: Indicators }) {
  const model = buildEvolution(indicators.byTerm);
  const official =
    indicators.cra.status === "found" && indicators.cra.value.provenance === "official"
      ? indicators.cra.value.value
      : null;
  const drops = indicators.drops;
  return (
    <ChartFrame
      testId="chart-evolution"
      title="Evolução das notas por período"
      description={describeTrend(indicators.trend)}
      legend={[
        { label: "Média do período", color: "series-1", kind: "line" },
        { label: "CRA acumulado (estimativa)", color: "series-2", kind: "dashed" },
      ]}
      table={{
        columns: ["Período", "Média do período", "CRA acumulado (estimativa)"],
        numeric: [1, 2],
        rows: model.terms.map((t, i) => [
          t,
          model.average[i] === null ? DASH : grade(model.average[i]!),
          model.cumulative[i] === null ? DASH : formatDecimal(model.cumulative[i]!, 2),
        ]),
      }}
      notes={
        <>
          Média do período = notas finais ponderadas pela carga horária. O CRA acumulado é uma estimativa período a
          período{official !== null ? ` — o valor oficial atual é ${formatDecimal(official, 2)}` : ""}.
          {drops.length > 0
            ? ` Maior queda: ${points(Math.max(...drops.map((d) => d.drop)))} (de ${drops.reduce((a, b) => (b.drop > a.drop ? b : a)).from} para ${drops.reduce((a, b) => (b.drop > a.drop ? b : a)).to}).`
            : ""}
        </>
      }
    >
      {model.terms.length >= 2 ? (
        <LineChart
          categories={model.terms}
          bounds={[0, 10]}
          format={grade}
          ariaLabel={`Evolução das notas em ${plural(model.terms.length, "período", "períodos")}. Use as setas para percorrer os períodos.`}
          series={[
            { id: "avg", label: "Média do período", color: "series-1", values: model.average },
            {
              id: "cra",
              label: "CRA acumulado (estimativa)",
              color: "series-2",
              values: model.cumulative,
              dashed: true,
            },
          ]}
        />
      ) : (
        <NoData text="São necessários ao menos 2 períodos com notas finais." />
      )}
    </ChartFrame>
  );
}

/** Aprovações, reprovações e trancamentos por período (colunas empilhadas). */
export function OutcomesChart({ indicators }: { indicators: Indicators }) {
  const model = buildOutcomes(indicators.byTerm);
  const { counts } = indicators;
  return (
    <ChartFrame
      testId="chart-outcomes"
      title="Desempenho por período"
      description={`${plural(counts.approved, "aprovação", "aprovações")}, ${plural(counts.failed, "reprovação", "reprovações")} e ${plural(counts.locked, "trancamento", "trancamentos")} no total.`}
      legend={[
        { label: "Aprovações", color: "series-1", kind: "rect" },
        { label: "Reprovações", color: "series-2", kind: "rect" },
        { label: "Trancamentos", color: "series-3", kind: "rect" },
      ]}
      table={{
        columns: ["Período", "Aprovações", "Reprovações", "Trancamentos", "CH aprovada"],
        numeric: [1, 2, 3, 4],
        rows: model.terms.map((t, i) => [
          t,
          model.approved[i]!,
          model.failed[i]!,
          model.locked[i]!,
          formatHours(model.approvedHours[i]!),
        ]),
      }}
    >
      {model.terms.length > 0 ? (
        <ColumnChart
          categories={model.terms}
          format={int}
          totalLabel="Disciplinas"
          ariaLabel={`Aprovações, reprovações e trancamentos em ${plural(model.terms.length, "período", "períodos")}. Use as setas para percorrer.`}
          series={[
            { id: "approved", label: "Aprovações", color: "series-1", values: model.approved },
            { id: "failed", label: "Reprovações", color: "series-2", values: model.failed },
            { id: "locked", label: "Trancamentos", color: "series-3", values: model.locked },
          ]}
        />
      ) : (
        <NoData text="Nenhuma disciplina com resultado final ou trancamento." />
      )}
    </ChartFrame>
  );
}

/** Distribuição das notas finais em faixas de 1 ponto (série única: sem legenda, valores no topo). */
export function DistributionChart({ indicators }: { indicators: Indicators }) {
  const bins = indicators.gradeDistribution;
  const total = totalGraded(bins);
  const mode = modalBin(bins);
  return (
    <ChartFrame
      testId="chart-distribution"
      title="Distribuição das notas"
      description={
        total === 0
          ? "Nenhuma nota final no histórico."
          : `${plural(total, "nota final", "notas finais")}; a faixa mais frequente é ${binLabel(mode!)} (${plural(mode!.count, "nota", "notas")}).`
      }
      table={{ columns: ["Faixa de nota", "Quantidade"], numeric: [1], rows: bins.map((b) => [binLabel(b), b.count]) }}
    >
      {total > 0 ? (
        <ColumnChart
          categories={bins.map(binLabel)}
          format={int}
          showTotals
          ariaLabel={`Distribuição de ${plural(total, "nota", "notas")} em faixas de 0 a 10. Use as setas para percorrer as faixas.`}
          series={[{ id: "count", label: "Notas", color: "series-1", values: bins.map((b) => b.count) }]}
        />
      ) : (
        <NoData text="Sem notas finais para distribuir." />
      )}
    </ChartFrame>
  );
}

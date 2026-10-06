import { Gauge, ListOrdered, Medal, TrendingDown, TrendingUp, Minus, Timer, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import type { GradedDiscipline, Indicators, Metric } from "@/core/domain";
import { formatDecimal, formatHours, formatPercent, plural } from "@/lib/format";
import { cn } from "@/lib/cn";
import { describeCraConsistency, describePace, describeTrend, points } from "./descriptions";
import { ProvenanceTag } from "./provenance-tag";

const DASH = (
  <>
    <span aria-hidden>—</span>
    <span className="sr-only">não disponível</span>
  </>
);

interface TileProps {
  label: string;
  value: ReactNode;
  provenance?: Parameters<typeof ProvenanceTag>[0]["provenance"];
  detail?: ReactNode;
  testId?: string;
}

function Tile({ label, value, provenance, detail, testId }: TileProps) {
  return (
    <Card className="flex flex-col gap-1 p-4" data-testid={testId}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</p>
        {provenance ? <ProvenanceTag provenance={provenance} /> : null}
      </div>
      <p className="text-2xl font-bold tabular-nums text-text sm:text-3xl">{value}</p>
      {detail ? <p className="text-xs text-text-muted">{detail}</p> : null}
    </Card>
  );
}

/** Tile genérico a partir de uma métrica (`Metric`), com motivo quando indisponível. */
function MetricTile({ label, metric, format, testId }: { label: string; metric: Metric; format: (v: number) => string; testId?: string }) {
  return metric.status === "found" ? (
    <Tile label={label} value={format(metric.value.value)} provenance={metric.value.provenance} detail={metric.value.basis} testId={testId} />
  ) : (
    <Tile label={label} value={DASH} detail={`Não disponível: ${metric.reason}.`} testId={testId} />
  );
}

function CraTile({ indicators }: { indicators: Indicators }) {
  const { cra } = indicators;
  const note = describeCraConsistency(indicators.craConsistency);
  if (cra.status !== "found") {
    return <Tile label="CRA" value={DASH} detail={`Não disponível: ${cra.reason}.`} testId="indicator-cra" />;
  }
  const { value, provenance, rule, decimals } = cra.value;
  return (
    <Tile
      label="CRA"
      testId="indicator-cra"
      value={formatDecimal(value, decimals ?? 2)}
      provenance={provenance}
      detail={
        provenance === "official" ? (
          <>Informado pelo próprio histórico.{note ? <span className="mt-1 block">{note}</span> : null}</>
        ) : (
          <>
            O histórico não informa o CRA. Estimativa pela regra {rule?.source === "document" ? "descrita no histórico" : "genérica"}:{" "}
            <span className="font-mono">{rule?.formula}</span>. Pode diferir do oficial.
          </>
        )
      }
    />
  );
}

function SectionTitle({ icon: Icon, children, id }: { icon: typeof Gauge; children: ReactNode; id: string }) {
  return (
    <h3 id={id} className="flex items-center gap-2 font-semibold text-text">
      <Icon aria-hidden className="size-5 text-primary" />
      {children}
    </h3>
  );
}

function GradeList({ items, empty }: { items: readonly GradedDiscipline[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-text-muted">{empty}</p>;
  return (
    <ol className="flex flex-col gap-2">
      {items.map((d) => (
        <li key={d.disciplineId} className="flex items-start justify-between gap-3 text-sm">
          <span className="min-w-0">
            <span className="font-medium text-text">{d.name}</span>
            <span className="block text-xs text-text-muted">
              {d.code}
              {d.term ? ` · ${d.term}` : ""}
            </span>
          </span>
          <span className="shrink-0 font-semibold tabular-nums text-text">{formatDecimal(d.grade, 1)}</span>
        </li>
      ))}
    </ol>
  );
}

const TrendIcon = { up: TrendingUp, down: TrendingDown, stable: Minus } as const;

/** Indicadores calculados (Etapa 4). Factual: avaliações e recomendações vêm na Etapa 6. */
export function IndicatorsSection({ indicators }: { indicators: Indicators }) {
  const { counts, workload } = indicators;
  const TrendSymbol = indicators.trend.status === "found" ? TrendIcon[indicators.trend.value.direction] : Minus;

  return (
    <section aria-labelledby="indicadores-titulo" className="flex flex-col gap-6">
      <h2 id="indicadores-titulo" className="text-xl font-semibold text-text">
        Indicadores
      </h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CraTile indicators={indicators} />
        <MetricTile label="Média ponderada" metric={indicators.weightedAverage} format={(v) => formatDecimal(v, 2)} testId="indicator-wavg" />
        <MetricTile label="Taxa de aprovação" metric={indicators.approvalRate} format={(v) => formatPercent(v, 1)} testId="indicator-approval" />
        <MetricTile label="Progresso no curso" metric={indicators.courseProgress} format={(v) => formatPercent(v)} testId="indicator-progress" />
      </div>

      <Card className="p-5">
        <SectionTitle icon={ListOrdered} id="situacoes-titulo">
          Situação das disciplinas
        </SectionTitle>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="indicator-counts">
          {(
            [
              ["Aprovações", counts.approved],
              ["Reprovações por nota", counts.failedByGrade],
              ["Reprovações por frequência", counts.failedByAttendance],
              ["Em andamento", counts.inProgress],
              ["Pendentes listadas", counts.pending],
              ["Trancadas", counts.locked],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-xl bg-surface-muted p-3">
              <dt className="text-xs text-text-muted">{label}</dt>
              <dd className="text-xl font-bold tabular-nums text-text">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-text-muted">
          {plural(counts.attempts, "disciplina com resultado final", "disciplinas com resultado final")}, contando
          repetições. {plural(counts.exempted, "dispensada ou aproveitada", "dispensadas ou aproveitadas")}. Média simples
          das notas:{" "}
          {indicators.averageGrade.status === "found" ? formatDecimal(indicators.averageGrade.value.value, 2) : "—"}.
          “Pendentes listadas” são as que o histórico lista como pendentes.
        </p>
      </Card>

      <Card className="p-5">
        <SectionTitle icon={Gauge} id="ch-titulo">
          Carga horária
        </SectionTitle>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {(
            [
              ["Exigida", workload.required],
              ["Integralizada", workload.completed],
              ["Pendente", workload.pending],
            ] as const
          ).map(([label, metric]) => (
            <div key={label} className="rounded-xl bg-surface-muted p-3">
              <dt className="flex items-center justify-between gap-2 text-xs text-text-muted">
                {label}
                {metric.status === "found" ? <ProvenanceTag provenance={metric.value.provenance} /> : null}
              </dt>
              <dd className="text-xl font-bold tabular-nums text-text">
                {metric.status === "found" ? formatHours(metric.value.value) : DASH}
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card className="p-5">
        <SectionTitle icon={TrendSymbol} id="evolucao-titulo">
          Evolução por período
        </SectionTitle>
        <p className="mt-2 text-sm text-text" data-testid="indicator-trend">
          {describeTrend(indicators.trend)}
        </p>
        {indicators.drops.length > 0 ? (
          <p className="mt-1 flex items-start gap-1.5 text-sm text-text" data-testid="indicator-drops">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
            Queda de {points(indicators.drops[0]!.drop)} na média de {indicators.drops[0]!.from} para{" "}
            {indicators.drops[0]!.to}
            {indicators.drops.length > 1
              ? ` e mais ${plural(indicators.drops.length - 1, "queda significativa", "quedas significativas")}`
              : ""}
            .
          </p>
        ) : null}
        {/* Rolagem horizontal só dentro da tabela no celular; focável para quem usa teclado. */}
        <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Tabela de desempenho por período">
          <table className="w-full min-w-[34rem] text-left text-sm" data-testid="indicator-terms">
            <caption className="sr-only">Desempenho por período letivo</caption>
            <thead>
              <tr className="border-b border-border text-xs text-text-muted">
                <th scope="col" className="py-2 pr-2 font-medium">Período</th>
                <th scope="col" className="px-2 py-2 text-right font-medium">Média</th>
                <th scope="col" className="px-2 py-2 text-right font-medium">CRA acumulado*</th>
                <th scope="col" className="px-2 py-2 text-right font-medium">Aprovações</th>
                <th scope="col" className="px-2 py-2 text-right font-medium">Reprovações</th>
                <th scope="col" className="px-2 py-2 text-right font-medium">Trancadas</th>
                <th scope="col" className="py-2 pl-2 text-right font-medium">CH aprovada</th>
              </tr>
            </thead>
            <tbody>
              {indicators.byTerm.map((t) => (
                <tr key={t.term} className="border-b border-border last:border-0">
                  <th scope="row" className="py-2 pr-2 font-medium tabular-nums text-text">
                    {t.term}
                    {t.inProgress > 0 && t.attempts === 0 ? <span className="ml-1 text-xs font-normal text-text-muted">(em andamento)</span> : null}
                  </th>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {t.weightedAverage.status === "found" ? formatDecimal(t.weightedAverage.value, 2) : DASH}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums text-text-muted">
                    {t.cumulativeCraEstimate.status === "found" ? formatDecimal(t.cumulativeCraEstimate.value, 2) : DASH}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">{t.approved}</td>
                  <td className={cn("px-2 py-2 text-right tabular-nums", t.failed > 0 && "font-semibold text-danger")}>{t.failed}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{t.locked}</td>
                  <td className="py-2 pl-2 text-right tabular-nums">{formatHours(t.approvedWorkloadHours)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-text-muted">
          Média = média das notas finais do período, ponderada pela carga horária. *CRA acumulado = estimativa calculada
          período a período; não é o valor oficial.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <SectionTitle icon={Medal} id="melhores-titulo">
            Maiores notas
          </SectionTitle>
          <div className="mt-3">
            <GradeList items={indicators.best} empty="Nenhuma nota final no histórico." />
          </div>
        </Card>
        <Card className="p-5">
          <SectionTitle icon={TrendingDown} id="menores-titulo">
            Menores notas
          </SectionTitle>
          <div className="mt-3">
            <GradeList items={indicators.worst} empty="Não há outras notas além das maiores." />
          </div>
        </Card>
        <Card className="p-5" data-testid="indicator-difficulties">
          <SectionTitle icon={TriangleAlert} id="reprovacoes-titulo">
            Disciplinas com reprovação
          </SectionTitle>
          {indicators.difficulties.length === 0 ? (
            <p className="mt-3 text-sm text-text-muted">Nenhuma reprovação no histórico.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {indicators.difficulties.map((d) => (
                <li key={d.code}>
                  <span className="font-medium text-text">{d.name}</span>
                  <span className="block text-xs text-text-muted">
                    {plural(d.failures, "reprovação", "reprovações")} em {plural(d.attempts, "tentativa", "tentativas")} ·{" "}
                    {d.approvedLater ? "aprovada depois" : d.inProgress ? "cursando novamente" : "ainda não aprovada"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5" data-testid="indicator-pace">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle icon={Timer} id="ritmo-titulo">
            Ritmo de integralização
          </SectionTitle>
          {indicators.pace.status === "found" ? <ProvenanceTag provenance="estimated" /> : null}
        </div>
        <p className="mt-2 text-sm text-text">{describePace(indicators.pace)}</p>
        {indicators.pace.status === "found" ? (
          <p className="mt-1 text-xs text-text-muted">{indicators.pace.value.basis}</p>
        ) : null}
      </Card>
    </section>
  );
}

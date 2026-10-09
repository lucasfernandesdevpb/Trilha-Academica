import type { ReactNode } from "react";
import { Meter } from "@/components/charts/meter";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Indicators } from "@/core/domain";
import { describeCraConsistency } from "@/features/analysis/indicators/descriptions";
import { ProvenanceTag } from "@/features/analysis/indicators/provenance-tag";
import { formatDecimal, formatHours, formatPercent, plural } from "@/lib/format";
import { progressParts } from "./model";

const Unavailable = ({ reason = "dados insuficientes" }: { reason?: string }) => (
  <>
    <p className="text-2xl font-semibold text-text-muted" aria-hidden>
      —
    </p>
    <p className="text-xs text-text-muted">Não disponível: {reason}.</p>
  </>
);

/** Tile de KPI: rótulo, valor (algarismos proporcionais), detalhe, procedência opcional. */
function StatTile({
  label,
  children,
  testId,
  tag,
}: {
  label: string;
  children: ReactNode;
  testId: string;
  tag?: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-1 p-4" data-testid={testId}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-text-muted">{label}</p>
        {tag}
      </div>
      {children}
    </Card>
  );
}

/** CRA em destaque (o "número herói" do painel — um único por tela). */
function CraHero({ indicators }: { indicators: Indicators }) {
  const { cra } = indicators;
  const note = describeCraConsistency(indicators.craConsistency);
  return (
    <Card className="flex flex-col gap-2 p-5" data-testid="indicator-cra">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-sans text-sm font-semibold uppercase tracking-[0.08em] text-text-muted">
          Coeficiente de Rendimento Acadêmico
        </h3>
        {cra.status === "found" ? <ProvenanceTag provenance={cra.value.provenance} /> : null}
      </div>
      {cra.status === "found" ? (
        <>
          <p className="font-serif text-6xl font-semibold tracking-tight text-text">
            {formatDecimal(cra.value.value, cra.value.decimals ?? 2)}
          </p>
          {cra.value.provenance === "official" ? (
            <p className="text-xs text-text-muted">
              Informado pelo próprio histórico.{note ? <span className="mt-1 block">{note}</span> : null}
            </p>
          ) : (
            <p className="text-xs text-text-muted">
              O histórico não informa o CRA. Estimativa pela regra{" "}
              {cra.value.rule?.source === "document" ? "descrita no histórico" : "genérica"}:{" "}
              <span className="font-mono">{cra.value.rule?.formula}</span>. Pode diferir do oficial.
            </p>
          )}
        </>
      ) : (
        <Unavailable reason={cra.reason} />
      )}
      <dl className="mt-auto grid grid-cols-2 gap-2 border-t border-border pt-3 text-sm">
        <div data-testid="indicator-wavg">
          <dt className="text-xs text-text-muted">Média ponderada</dt>
          <dd className="font-semibold tabular-nums text-text">
            {indicators.weightedAverage.status === "found"
              ? formatDecimal(indicators.weightedAverage.value.value, 2)
              : "Não disponível"}
          </dd>
        </div>
        <div data-testid="indicator-avg">
          <dt className="text-xs text-text-muted">Média simples</dt>
          <dd className="font-semibold tabular-nums text-text">
            {indicators.averageGrade.status === "found"
              ? formatDecimal(indicators.averageGrade.value.value, 2)
              : "Não disponível"}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function ProgressCard({ indicators }: { indicators: Indicators }) {
  const parts = progressParts(indicators);
  const progress = indicators.courseProgress;
  return (
    <Card className="flex h-full flex-col gap-3 p-5" data-testid="indicator-progress">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-sans text-sm font-semibold uppercase tracking-[0.08em] text-text-muted">
          Progresso no curso
        </h3>
        {progress.status === "found" ? <ProvenanceTag provenance={progress.value.provenance} /> : null}
      </div>
      {progress.status === "found" && parts ? (
        <>
          <p className="font-serif text-5xl font-semibold tracking-tight text-text">
            {formatPercent(progress.value.value)}
          </p>
          <Meter value={progress.value.value} label={`Progresso no curso: ${formatPercent(progress.value.value)}`} />
          <dl className="grid grid-cols-3 gap-2 text-sm">
            {(
              [
                ["Integralizada", parts.completed],
                ["Pendente", parts.pending],
                ["Exigida", parts.required],
              ] as const
            ).map(([label, hours]) => (
              <div key={label}>
                <dt className="text-xs text-text-muted">{label}</dt>
                <dd className="font-semibold text-text">{formatHours(hours)}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <Unavailable reason={progress.status === "missing" ? progress.reason : "dados incompletos"} />
      )}
    </Card>
  );
}

/** Visão geral: CRA, progresso e os números-chave (sem gráfico de uma barra só). */
export function Overview({ indicators }: { indicators: Indicators }) {
  const { counts, approvalRate, workload } = indicators;
  return (
    <section aria-labelledby="visao-geral" className="flex flex-col gap-5">
      <SectionHeading id="visao-geral" number="1" title="Visão geral" rule={false}>
        O coeficiente, o progresso no curso e os números que resumem o seu histórico.
      </SectionHeading>
      <div className="grid gap-4 lg:grid-cols-3">
        <CraHero indicators={indicators} />
        <div className="lg:col-span-2">
          <ProgressCard indicators={indicators} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Aprovação"
          testId="indicator-approval"
          tag={approvalRate.status === "found" ? <ProvenanceTag provenance="calculated" /> : undefined}
        >
          {approvalRate.status === "found" ? (
            <>
              <p className="font-serif text-4xl font-semibold text-text">
                {formatPercent(approvalRate.value.value, 1)}
              </p>
              <p className="text-xs text-text-muted">{approvalRate.value.basis}</p>
            </>
          ) : (
            <Unavailable reason={approvalRate.reason} />
          )}
        </StatTile>
        <StatTile label="Componentes concluídos" testId="indicator-completed">
          <p className="font-serif text-4xl font-semibold text-text">{counts.completedComponents}</p>
          <p className="text-xs text-text-muted">
            Disciplinas distintas aprovadas ou dispensadas
            {counts.exempted > 0 ? ` (${plural(counts.exempted, "dispensada", "dispensadas")})` : ""}.
          </p>
        </StatTile>
        <StatTile label="Reprovações" testId="indicator-failures">
          <p className="font-serif text-4xl font-semibold text-text">{counts.failed}</p>
          <p className="text-xs text-text-muted">
            {counts.failed === 0
              ? "Nenhuma reprovação no histórico."
              : `${plural(counts.failedByGrade, "por nota", "por nota")} · ${plural(counts.failedByAttendance, "por frequência", "por frequência")}.`}
          </p>
        </StatTile>
        <StatTile label="Pendências" testId="indicator-pending">
          <p className="font-serif text-4xl font-semibold text-text">{counts.pending + counts.inProgress}</p>
          <p className="text-xs text-text-muted">
            {plural(counts.pending, "disciplina pendente listada", "disciplinas pendentes listadas")},{" "}
            {plural(counts.inProgress, "em andamento", "em andamento")}
            {workload.pending.status === "found"
              ? ` · ${formatHours(workload.pending.value.value)} a integralizar`
              : ""}
            .
          </p>
        </StatTile>
      </div>
    </section>
  );
}

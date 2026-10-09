import { Medal, Timer, TrendingDown, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import type { GradedDiscipline, Indicators } from "@/core/domain";
import { describePace } from "@/features/analysis/indicators/descriptions";
import { ProvenanceTag } from "@/features/analysis/indicators/provenance-tag";
import { formatDecimal, plural } from "@/lib/format";

function Title({ icon: Icon, children }: { icon: typeof Medal; children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 text-xl text-text">
      <Icon aria-hidden className="size-5 text-primary" strokeWidth={1.5} />
      {children}
    </h3>
  );
}

function GradeList({ items, empty }: { items: readonly GradedDiscipline[]; empty: string }) {
  if (items.length === 0) return <p className="mt-3 text-sm text-text-muted">{empty}</p>;
  return (
    <ol className="mt-3 flex flex-col gap-2">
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

/** Destaques factuais: maiores/menores notas, reprovações e ritmo (avaliações ficam na aba Observações). */
export function Insights({ indicators }: { indicators: Indicators }) {
  return (
    <section aria-labelledby="destaques" className="flex flex-col gap-5">
      <SectionHeading id="destaques" number="3" title="Destaques">
        Onde o percurso foi melhor, onde foi mais difícil e em que ritmo a carga horária vem sendo cumprida.
      </SectionHeading>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="p-5">
          <Title icon={Medal}>Maiores notas</Title>
          <GradeList items={indicators.best} empty="Nenhuma nota final no histórico." />
        </Card>
        <Card className="p-5">
          <Title icon={TrendingDown}>Menores notas</Title>
          <GradeList items={indicators.worst} empty="Não há outras notas além das maiores." />
        </Card>
        <Card className="p-5 md:col-span-2 lg:col-span-1" data-testid="indicator-difficulties">
          <Title icon={TriangleAlert}>Disciplinas com reprovação</Title>
          {indicators.difficulties.length === 0 ? (
            <p className="mt-3 text-sm text-text-muted">Nenhuma reprovação no histórico.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {indicators.difficulties.map((d) => (
                <li key={d.code}>
                  <span className="font-medium text-text">{d.name}</span>
                  <span className="block text-xs text-text-muted">
                    {plural(d.failures, "reprovação", "reprovações")} em {plural(d.attempts, "tentativa", "tentativas")}{" "}
                    · {d.approvedLater ? "aprovada depois" : d.inProgress ? "cursando novamente" : "ainda não aprovada"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card className="p-5" data-testid="indicator-pace">
        <div className="flex items-center justify-between gap-2">
          <Title icon={Timer}>Ritmo de integralização</Title>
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

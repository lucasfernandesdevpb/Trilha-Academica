"use client";

import { BookOpen, CalendarClock, Medal, TrendingUp, TriangleAlert, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import type { Recommendation, RecommendationKind, RecommendationPriority } from "@/core/domain";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/format";

/** Tipo = ícone + rótulo (nunca só cor). */
export const KIND_UI: Record<RecommendationKind, { label: string; icon: LucideIcon; tone: string }> = {
  attention: { label: "Ponto de atenção", icon: TriangleAlert, tone: "text-warning" },
  organization: { label: "Planejamento", icon: CalendarClock, tone: "text-info" },
  evolution: { label: "Trajetória", icon: TrendingUp, tone: "text-primary" },
  strength: { label: "Ponto forte", icon: Medal, tone: "text-success" },
};

export const PRIORITY_LABEL: Record<RecommendationPriority, string> = {
  high: "Prioridade alta",
  medium: "Prioridade média",
  low: "Prioridade baixa",
};

const KINDS = Object.keys(KIND_UI) as RecommendationKind[];

function RecommendationCard({ item }: { item: Recommendation }) {
  const ui = KIND_UI[item.kind];
  const Icon = ui.icon;
  return (
    <li>
      <Card className="p-5 sm:p-6" data-testid="recommendation" data-id={item.id}>
        <p className={cn("flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em]", ui.tone)}>
          <Icon aria-hidden className="size-4" strokeWidth={1.8} />
          {ui.label}
          <span className="font-normal normal-case tracking-normal text-text-muted">
            {" "}
            · {PRIORITY_LABEL[item.priority]}
          </span>
        </p>
        <h3 className="mt-2 text-xl text-text">{item.title}</h3>
        <p className="mt-2 max-w-3xl text-text text-pretty">{item.message}</p>
        <div className="mt-4 border-l-2 border-border-strong pl-4">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">Com base no seu histórico</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[0.95rem] text-text-muted">
            {item.evidence.map((e) => (
              <li key={e} className="break-words">
                {e}
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </li>
  );
}

/** Lista de observações (já ordenadas por prioridade) com filtro por tipo. */
export function RecommendationsList({ items }: { items: readonly Recommendation[] }) {
  const [kind, setKind] = useState<RecommendationKind | "all">("all");
  const present = KINDS.filter((k) => items.some((i) => i.kind === k));
  const shown = kind === "all" ? items : items.filter((i) => i.kind === kind);

  return (
    <section aria-labelledby="recomendacoes-titulo" className="flex flex-col gap-4">
      <SectionHeading id="recomendacoes-titulo" number="2" title="Observações sobre o percurso">
        Leituras feitas a partir do seu histórico, das mais urgentes para as demais, cada uma com os dados que a
        sustentam. São pontos de partida para conversar com a coordenação do curso — não decisões.
      </SectionHeading>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={BookOpen}
            title="Nenhuma observação específica"
            description="Os dados do seu histórico não levantaram nenhum dos pontos que costumamos observar."
          />
        </Card>
      ) : (
        <>
          {present.length > 1 ? (
            <div className="flex flex-wrap gap-2 print:hidden" role="group" aria-label="Filtrar observações por tipo">
              {(["all", ...present] as const).map((k) => {
                const count = k === "all" ? items.length : items.filter((i) => i.kind === k).length;
                const selected = kind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setKind(k)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors sm:min-h-9",
                      selected
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border text-text-muted hover:bg-surface-muted hover:text-text",
                    )}
                  >
                    {k === "all" ? "Todas" : KIND_UI[k].label} <span className="tabular-nums">{count}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
          <p className="sr-only" aria-live="polite">
            {plural(shown.length, "observação exibida", "observações exibidas")}
          </p>
          <ol className="flex flex-col gap-3">
            {shown.map((item) => (
              <RecommendationCard key={item.id} item={item} />
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

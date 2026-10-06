"use client";

import { CalendarClock, Sparkles, TrendingUp, TriangleAlert, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { Recommendation, RecommendationKind, RecommendationPriority } from "@/core/domain";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/format";

/** Tipo = ícone + rótulo (nunca só cor). */
export const KIND_UI: Record<RecommendationKind, { label: string; icon: LucideIcon; tone: string }> = {
  attention: { label: "Atenção", icon: TriangleAlert, tone: "bg-warning-soft text-warning" },
  organization: { label: "Organização", icon: CalendarClock, tone: "bg-info-soft text-info" },
  evolution: { label: "Evolução", icon: TrendingUp, tone: "bg-primary-soft text-primary" },
  strength: { label: "Ponto forte", icon: Sparkles, tone: "bg-success-soft text-success" },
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
      <Card className="flex gap-4 p-4 sm:p-5" data-testid="recommendation" data-id={item.id}>
        <span
          className={cn("hidden size-9 shrink-0 items-center justify-center rounded-xl sm:flex", ui.tone)}
          aria-hidden
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
            {/* No celular o ícone vai para a linha do tipo, liberando largura para o texto. */}
            <span
              className={cn("flex size-6 shrink-0 items-center justify-center rounded-lg sm:hidden", ui.tone)}
              aria-hidden
            >
              <Icon className="size-3.5" />
            </span>
            {ui.label} · {PRIORITY_LABEL[item.priority]}
          </p>
          <h3 className="mt-0.5 font-semibold text-text">{item.title}</h3>
          <p className="mt-1.5 text-sm text-text">{item.message}</p>
          <div className="mt-3 rounded-xl bg-surface-muted p-3">
            <p className="text-xs font-semibold text-text-muted">Com base no seu histórico</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-text-muted">
              {item.evidence.map((e) => (
                <li key={e} className="break-words">
                  {e}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </li>
  );
}

/** Lista de recomendações (já ordenadas por prioridade) com filtro por tipo. */
export function RecommendationsList({ items }: { items: readonly Recommendation[] }) {
  const [kind, setKind] = useState<RecommendationKind | "all">("all");
  const present = KINDS.filter((k) => items.some((i) => i.kind === k));
  const shown = kind === "all" ? items : items.filter((i) => i.kind === kind);

  return (
    <section aria-labelledby="recomendacoes-titulo" className="flex flex-col gap-4">
      <div>
        <h2 id="recomendacoes-titulo" className="text-lg font-semibold text-text">
          Recomendações
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Sugestões automáticas a partir dos dados do seu histórico, das mais urgentes para as demais. Cada uma mostra
          os dados em que se baseia. Não substituem a orientação da coordenação do seu curso.
        </p>
      </div>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Sparkles}
            title="Nenhuma recomendação específica"
            description="Os dados do seu histórico não acionaram nenhuma das regras de recomendação."
          />
        </Card>
      ) : (
        <>
          {present.length > 1 ? (
            <div className="flex flex-wrap gap-2 print:hidden" role="group" aria-label="Filtrar recomendações por tipo">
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
                      "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors sm:min-h-9",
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
            {plural(shown.length, "recomendação exibida", "recomendações exibidas")}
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

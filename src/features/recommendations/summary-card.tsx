import { ArrowRight, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PerformanceScore, Recommendation } from "@/core/domain";
import { scoreBandLabel } from "@/core/recommendations";
import { formatDecimal, plural } from "@/lib/format";

/** Resumo no Painel: nota + contagem de recomendações, com atalho para a aba completa. */
export function RecommendationsSummary({
  score,
  recommendations,
  onOpen,
}: {
  score: PerformanceScore;
  recommendations: readonly Recommendation[];
  onOpen: () => void;
}) {
  const high = recommendations.filter((r) => r.priority === "high").length;
  const top = recommendations[0];
  return (
    <Card
      className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center print:hidden"
      data-testid="recommendations-summary"
    >
      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
        aria-hidden
      >
        <Lightbulb className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold text-text">
          {score.overall.status === "found"
            ? `Nota de desempenho: ${formatDecimal(score.overall.value.value, 1)} · ${scoreBandLabel(score.overall.value.band)}`
            : "Nota de desempenho indisponível"}
        </h2>
        <p className="mt-0.5 text-sm text-text-muted">
          {recommendations.length === 0
            ? "Nenhuma recomendação específica para o seu histórico."
            : `${plural(recommendations.length, "recomendação", "recomendações")}${high > 0 ? `, ${plural(high, "de prioridade alta", "de prioridade alta")}` : ""}${top ? `. Primeira: ${top.title}.` : "."}`}
        </p>
      </div>
      <Button variant="secondary" onClick={onOpen} className="shrink-0">
        Ver recomendações
        <ArrowRight aria-hidden className="size-4" />
      </Button>
    </Card>
  );
}

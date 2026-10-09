import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PerformanceScore, Recommendation } from "@/core/domain";
import { scoreBandLabel } from "@/core/recommendations";
import { formatDecimal, plural } from "@/lib/format";

/** Resumo no Panorama: nota + contagem de observações, com atalho para a aba completa. */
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
      className="flex flex-col gap-4 border-l-[3px] border-l-primary p-5 sm:flex-row sm:items-center print:hidden"
      data-testid="recommendations-summary"
    >
      <div className="min-w-0 flex-1">
        <h2 className="text-xl text-text">
          {score.overall.status === "found"
            ? `Nota de desempenho: ${formatDecimal(score.overall.value.value, 1)} · ${scoreBandLabel(score.overall.value.band)}`
            : "Nota de desempenho indisponível"}
        </h2>
        <p className="mt-1 text-text-muted">
          {recommendations.length === 0
            ? "O seu histórico não levantou nenhuma observação específica."
            : `${plural(recommendations.length, "observação", "observações")} sobre o seu percurso${high > 0 ? `, ${plural(high, "de prioridade alta", "de prioridade alta")}` : ""}${top ? `. A primeira: ${top.title.charAt(0).toLowerCase()}${top.title.slice(1)}.` : "."}`}
        </p>
      </div>
      <Button variant="secondary" onClick={onOpen} className="shrink-0">
        Ler as observações
        <ArrowRight aria-hidden className="size-4" />
      </Button>
    </Card>
  );
}

import { Info } from "lucide-react";
import { Meter } from "@/components/charts/meter";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import type { PerformanceScore, ScoreCategory } from "@/core/domain";
import { SCORE_BANDS, scoreBandLabel } from "@/core/recommendations";
import { ProvenanceTag } from "@/features/analysis/indicators/provenance-tag";
import { formatDecimal, formatPercent } from "@/lib/format";

function CategoryRow({ category }: { category: ScoreCategory }) {
  const { label, weight, score, explanation, usesEstimate, id } = category;
  return (
    <li className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0" data-testid={`score-${id}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h4 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-text">
          {label}
          <span className="text-xs font-normal text-text-muted">peso {formatPercent(weight)}</span>
          {usesEstimate && score.status === "found" ? <ProvenanceTag provenance="estimated" /> : null}
        </h4>
        <p className="text-sm font-semibold tabular-nums text-text">
          {score.status === "found" ? (
            <>
              {formatDecimal(score.value, 1)}
              <span className="font-normal text-text-muted"> / 10</span>
            </>
          ) : (
            <span className="font-normal text-text-muted">Não disponível</span>
          )}
        </p>
      </div>
      {score.status === "found" ? (
        <Meter value={score.value / 10} label={`${label}: ${formatDecimal(score.value, 1)} de 10`} />
      ) : null}
      <p className="text-xs text-text-muted">
        {score.status === "missing" ? <span className="font-medium text-text">Motivo: {score.reason}. </span> : null}
        {explanation}
      </p>
    </li>
  );
}

/** A conta exata (peso × nota) para o aluno conferir a nota geral. */
function Arithmetic({
  categories,
  coverage,
  result,
}: {
  categories: readonly ScoreCategory[];
  coverage: number;
  result: number;
}) {
  const used = categories.filter((c) => c.score.status === "found");
  const sum = used.reduce((s, c) => s + c.weight * (c.score.status === "found" ? c.score.value : 0), 0);
  const d3 = (v: number) => formatDecimal(v, 3);
  return (
    <div className="rounded-md bg-surface-muted p-3" data-testid="score-arithmetic">
      <p className="text-xs font-semibold text-text-muted">A conta</p>
      <table className="mt-1 w-full text-xs text-text-muted">
        <caption className="sr-only">Contribuição de cada categoria para a nota geral</caption>
        <tbody>
          {used.map((c) => (
            <tr key={c.id}>
              <th scope="row" className="py-0.5 pr-2 text-left font-normal">
                {c.label}
              </th>
              <td className="whitespace-nowrap py-0.5 text-right tabular-nums">
                {formatDecimal(c.weight, 2)} × {c.score.status === "found" ? formatDecimal(c.score.value, 1) : ""} ={" "}
                {d3(c.weight * (c.score.status === "found" ? c.score.value : 0))}
              </td>
            </tr>
          ))}
          <tr className="border-t border-border font-semibold text-text">
            <th scope="row" className="pt-1 pr-2 text-left">
              {coverage < 1 ? `Soma ÷ ${formatDecimal(coverage, 2)}` : "Soma"}
            </th>
            <td className="whitespace-nowrap pt-1 text-right tabular-nums">
              {coverage < 1 ? `${d3(sum)} ÷ ${formatDecimal(coverage, 2)} ≈ ` : `${d3(sum)} ≈ `}
              {formatDecimal(result, 1)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Nota de desempenho: número em destaque, faixa, cobertura e as cinco categorias com a conta de cada uma. */
export function ScorePanel({ score }: { score: PerformanceScore }) {
  const { overall, categories } = score;
  return (
    <section aria-labelledby="nota-titulo" className="flex flex-col gap-5">
      <SectionHeading id="nota-titulo" number="1" title="Nota de desempenho" rule={false}>
        Um indicador do próprio Trilha, de 0 a 10, para ajudar a ler o conjunto. A conta está à vista, categoria por
        categoria.
      </SectionHeading>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col gap-3 p-5" data-testid="score-overall">
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-text-muted">Nota geral</p>
          {overall.status === "found" ? (
            <>
              <p className="text-text">
                <span className="font-serif text-6xl font-semibold tracking-tight">
                  {formatDecimal(overall.value.value, 1)}
                </span>
                <span className="ml-1 text-lg text-text-muted">/ 10</span>
              </p>
              <p className="font-serif text-xl italic text-text">{scoreBandLabel(overall.value.band)}</p>
              {overall.value.coverage < 1 ? (
                <p className="text-xs text-text-muted">
                  Calculada com {formatPercent(overall.value.coverage)} dos pesos: as categorias sem dados ficaram de
                  fora e os pesos das demais foram reajustados.
                </p>
              ) : null}
            </>
          ) : (
            <>
              <p className="text-2xl font-semibold text-text-muted" aria-hidden>
                —
              </p>
              <p className="text-xs text-text-muted">Não disponível: {overall.reason}.</p>
            </>
          )}
          {overall.status === "found" ? (
            <Arithmetic categories={categories} coverage={overall.value.coverage} result={overall.value.value} />
          ) : null}
          <p className="mt-auto flex gap-2 border-t border-border pt-3 text-xs text-text-muted">
            <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Indicador do Trilha Acadêmica, calculado a partir do seu histórico.{" "}
              <strong className="font-semibold">Não é uma nota oficial</strong> da instituição.
            </span>
          </p>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="text-xl text-text">Como a nota é composta</h3>
          <p className="mt-1 text-sm text-text-muted">
            Média ponderada das categorias abaixo (cada uma de 0 a 10). Faixas:{" "}
            {SCORE_BANDS.map((b, i) => (
              <span key={b.band}>
                {b.label}{" "}
                {i === 0
                  ? `≥ ${formatDecimal(b.from, 1)}`
                  : i === SCORE_BANDS.length - 1
                    ? `< ${formatDecimal(SCORE_BANDS[i - 1]!.from, 1)}`
                    : `${formatDecimal(b.from, 1)}–${formatDecimal(SCORE_BANDS[i - 1]!.from - 0.1, 1)}`}
                {i < SCORE_BANDS.length - 1 ? " · " : "."}
              </span>
            ))}
          </p>
          <ul className="mt-4 divide-y divide-border">
            {categories.map((c) => (
              <CategoryRow key={c.id} category={c} />
            ))}
          </ul>
        </Card>
      </div>
    </section>
  );
}

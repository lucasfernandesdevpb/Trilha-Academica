"use client";

import { Printer, RotateCcw, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldValue } from "@/components/ui/field-value";
import type { AcademicHistory, Indicators, PerformanceScore, Recommendation } from "@/core/domain";
import { useAnalysisSession } from "@/features/session/analysis-session";
import { formatDecimal } from "@/lib/format";
import { Tabs } from "@/components/ui/tabs";
import { DistributionChart, EvolutionChart, OutcomesChart } from "@/features/dashboard/charts";
import { Insights } from "@/features/dashboard/insights";
import { Overview } from "@/features/dashboard/overview";
import { RecommendationsList } from "@/features/recommendations/recommendations-list";
import { ScorePanel } from "@/features/recommendations/score-panel";
import { RecommendationsSummary } from "@/features/recommendations/summary-card";
import { SectionHeading } from "@/components/ui/section-heading";
import { DisciplinesTable } from "./disciplines-table";

function InfoGrid({ items }: { items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">{label}</dt>
          <dd className="mt-0.5 font-serif text-[1.05rem] text-text break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Página da análise (dashboard): cabeçalho, avisos e quatro abas —
 * Painel (visão geral, gráficos, destaques), Recomendações (nota + sugestões), Disciplinas e Dados lidos.
 */
export function HistoryReview({
  history,
  indicators,
  score,
  recommendations,
}: {
  history: AcademicHistory;
  indicators: Indicators;
  score: PerformanceScore;
  recommendations: readonly Recommendation[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState("painel");
  const [printedOn] = useState(() => new Date().toLocaleDateString("pt-BR"));
  const openRecommendations = () => {
    setTab("recomendacoes");
    // Leva o foco à aba aberta (quem usa teclado ou leitor de tela percebe a troca).
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
  };
  const { clear } = useAnalysisSession();
  const restart = () => {
    clear();
    router.push("/");
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-primary">
            <FieldValue field={history.institution} />
          </p>
          <h1 className="mt-2 text-[2.1rem] leading-tight text-text sm:text-[2.6rem]">Sua análise acadêmica</h1>
          <p className="mt-2 font-serif text-lg italic text-text-muted">
            {history.issuedAt.status === "found" ? `Histórico emitido em ${history.issuedAt.value} · ` : ""}
            {history.source.pageCount} {history.source.pageCount === 1 ? "página" : "páginas"} · {history.stats.rows}{" "}
            {history.stats.rows === 1 ? "componente curricular lido" : "componentes curriculares lidos"}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 print:hidden">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer aria-hidden className="size-4" />
            Imprimir ou salvar PDF
          </Button>
          <Button variant="secondary" onClick={restart}>
            <RotateCcw aria-hidden className="size-4" />
            Enviar outro histórico
          </Button>
        </div>
      </header>
      <p className="hidden text-xs text-text-muted print:block">
        Gerado pelo Trilha Acadêmica em {printedOn} a partir do histórico enviado. Não é um documento oficial: os
        índices oficiais são os do próprio histórico.
      </p>

      {history.warnings.length > 0 ? (
        <Alert tone="warning" title="Alguns trechos merecem uma conferência">
          <ul className="list-disc space-y-1 pl-4">
            {history.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <Tabs
        label="Seções da análise"
        value={tab}
        onValueChange={setTab}
        items={[
          {
            id: "painel",
            label: "Panorama",
            content: (
              <div className="flex flex-col gap-12">
                <Overview indicators={indicators} />
                <RecommendationsSummary score={score} recommendations={recommendations} onOpen={openRecommendations} />
                <section aria-labelledby="graficos" className="flex flex-col gap-5">
                  <SectionHeading id="graficos" number="2" title="O percurso, período a período">
                    Como as médias, os resultados e as notas se distribuem ao longo do curso. Cada gráfico tem a sua
                    tabela, com os mesmos números.
                  </SectionHeading>
                  <EvolutionChart indicators={indicators} />
                  <div className="grid gap-4 lg:grid-cols-2">
                    <OutcomesChart indicators={indicators} />
                    <DistributionChart indicators={indicators} />
                  </div>
                </section>
                <Insights indicators={indicators} />
              </div>
            ),
          },
          {
            id: "recomendacoes",
            label: "Observações",
            content: (
              <div className="flex flex-col gap-8">
                <ScorePanel score={score} />
                <RecommendationsList items={recommendations} />
              </div>
            ),
          },
          {
            id: "disciplinas",
            label: `Disciplinas (${history.disciplines.length})`,
            printTitle: false,
            content: <DisciplinesTable disciplines={history.disciplines} />,
          },
          {
            id: "dados",
            label: "Dados lidos",
            content: (
              <div className="flex flex-col gap-6">
                <HistoryData history={history} />
              </div>
            ),
          },
        ]}
      />

      <p className="flex items-center gap-2 border-t border-border pt-4 text-sm text-text-muted">
        <TriangleAlert aria-hidden className="size-4 shrink-0" />
        Esta leitura existe só nesta aba do navegador e desaparece quando você recarrega a página. Para guardá-la, use
        “Imprimir ou salvar PDF”.
      </p>
    </div>
  );
}

/** Dados lidos do histórico: aluno e curso, outros índices e equivalências. */
function HistoryData({ history }: { history: AcademicHistory }) {
  const { course, student, officialIndices } = history;
  return (
    <>
      <Card className="p-5">
        <h2 className="mb-4 text-2xl text-text">Aluno e curso</h2>
        <InfoGrid
          items={[
            ["Nome", <FieldValue key="n" field={student.name} />],
            ["Matrícula", <FieldValue key="m" field={student.registration} />],
            ["Curso", <FieldValue key="c" field={course.name} />],
            ["Campus", <FieldValue key="ca" field={course.campus} />],
            ["Turno", <FieldValue key="t" field={course.shift} />],
            ["Modalidade", <FieldValue key="mo" field={course.modality} />],
            ["Currículo", <FieldValue key="cu" field={course.curriculum} />],
            [
              "Ingresso",
              <span key="i">
                <FieldValue field={course.entryTerm} />
                {course.entryForm.status === "found" ? ` · ${course.entryForm.value}` : null}
              </span>,
            ],
            ["Situação no curso", <FieldValue key="s" field={course.academicStatus} />],
            [
              "Período atual",
              <FieldValue
                key="p"
                field={course.periodProgress}
                format={(p) =>
                  `${p.current}º${p.min !== undefined && p.max !== undefined ? ` (mín. ${p.min}, máx. ${p.max})` : ""}`
                }
              />,
            ],
            [
              "Prazo de conclusão",
              <FieldValue
                key="pr"
                field={course.completionDeadline}
                format={(d) => (d.max ? `${d.expected} (máximo ${d.max})` : d.expected)}
              />,
            ],
            [
              "Trancamentos",
              <FieldValue
                key="tr"
                field={course.lockedTerms}
                format={(l) => (l.max !== undefined ? `${l.used} de ${l.max}` : String(l.used))}
              />,
            ],
          ]}
        />
      </Card>
      {Object.keys(officialIndices.others).length > 0 ? (
        <p className="text-sm text-text-muted">
          Outros índices informados no histórico:{" "}
          {Object.entries(officialIndices.others)
            .map(([k, v]) => `${k} ${formatDecimal(v, 2)}`)
            .join(" · ")}
        </p>
      ) : null}

      {history.equivalences.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-2xl text-text">Equivalências</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-text">
            {history.equivalences.map((e) => (
              <li key={`${e.fulfilledCode}-${e.viaCode}`}>
                <span className="font-medium">{e.fulfilledName}</span>{" "}
                <span className="text-text-muted">({e.fulfilledCode})</span> cumprida por{" "}
                <span className="font-medium">{e.viaName}</span> <span className="text-text-muted">({e.viaCode})</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  );
}

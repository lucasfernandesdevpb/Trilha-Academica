"use client";

import { ArrowLeftRight, BookOpenCheck, ClipboardCheck, RotateCcw, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldValue } from "@/components/ui/field-value";
import type { AcademicHistory, Field } from "@/core/domain";
import { useAnalysisSession } from "@/features/session/analysis-session";
import { formatDecimal, formatHours } from "@/lib/format";
import { DisciplinesTable } from "./disciplines-table";

/** Casas decimais do CRA como impresso (ex.: "6.81" → 2), para não arredondar o valor oficial. */
const decimalsOf = (field: Field<number>) =>
  field.status === "found" ? (/[.,](\d+)$/.exec(field.raw ?? "")?.[1]?.length ?? 2) : 2;

function InfoGrid({ items }: { items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</dt>
          <dd className="mt-0.5 text-sm font-medium text-text break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Conferência dos dados lidos do histórico (Etapa 3). Mostra tudo o que foi
 * identificado — e o que não foi — para o aluno validar antes da análise.
 */
export function HistoryReview({ history }: { history: AcademicHistory }) {
  const router = useRouter();
  const { clear } = useAnalysisSession();
  const { course, student, officialIndices, workload } = history;

  const restart = () => {
    clear();
    router.push("/");
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">
            <FieldValue field={history.institution} />
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">Dados lidos do seu histórico</h1>
          <p className="mt-1 text-sm text-text-muted">
            {history.issuedAt.status === "found" ? `Emitido em ${history.issuedAt.value} · ` : ""}
            {history.source.pageCount}{" "}
            {history.source.pageCount === 1 ? "página" : "páginas"} · {history.stats.rows} disciplinas identificadas ·
            reconhecimento {Math.round(history.source.recognitionConfidence * 100)}%. Confira se está tudo certo.
          </p>
        </div>
        <Button variant="secondary" onClick={restart} className="shrink-0">
          <RotateCcw aria-hidden className="size-4" />
          Enviar outro histórico
        </Button>
      </header>

      <Alert tone="info" title="Indicadores e recomendações em breve">
        Esta é a leitura dos dados do histórico. O CRA, as estatísticas, os gráficos e as recomendações chegam nas
        próximas etapas do aplicativo.
      </Alert>

      {history.warnings.length > 0 ? (
        <Alert tone="warning" title="Pontos para conferir na leitura">
          <ul className="list-disc space-y-1 pl-4">
            {history.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-text">
            <BookOpenCheck aria-hidden className="size-5 text-primary" />
            Aluno e curso
          </h2>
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

        <div className="flex flex-col gap-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold text-text">
              <ClipboardCheck aria-hidden className="size-5 text-primary" />
              CRA oficial
            </h2>
            {officialIndices.cra.status === "found" ? (
              <>
                <p className="mt-3 text-4xl font-bold tabular-nums text-text" data-testid="official-cra">
                  {formatDecimal(officialIndices.cra.value, decimalsOf(officialIndices.cra))}
                </p>
                <p className="mt-1 text-xs text-text-muted">Valor informado pelo próprio histórico.</p>
              </>
            ) : (
              <p className="mt-3 text-sm text-text-muted" data-testid="official-cra">
                O CRA <strong className="font-medium text-text">não foi encontrado</strong> neste histórico. Não vamos
                apresentar nenhum valor como oficial.
              </p>
            )}
            {Object.keys(officialIndices.others).length > 0 ? (
              <p className="mt-3 text-sm text-text-muted">
                Outros índices:{" "}
                {Object.entries(officialIndices.others)
                  .map(([k, v]) => `${k} ${formatDecimal(v, 2)}`)
                  .join(" · ")}
              </p>
            ) : null}
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold text-text">Carga horária</h2>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {(
                [
                  ["Exigida", workload.required],
                  ["Integralizada", workload.completed],
                  ["Pendente", workload.pending],
                ] as const
              ).map(([label, field]) => (
                <div key={label} className="rounded-xl bg-surface-muted px-1 py-2">
                  <dt className="text-xs text-text-muted">{label}</dt>
                  <dd className="text-sm font-semibold tabular-nums text-text">
                    <FieldValue field={field} format={formatHours} compact />
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>

      <DisciplinesTable disciplines={history.disciplines} />

      {history.equivalences.length > 0 ? (
        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-text">
            <ArrowLeftRight aria-hidden className="size-5 text-primary" />
            Equivalências
          </h2>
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

      <p className="flex items-center gap-2 text-xs text-text-muted">
        <TriangleAlert aria-hidden className="size-4 shrink-0" />
        Estes dados existem só nesta aba do navegador e são apagados ao recarregar a página.
      </p>
    </div>
  );
}

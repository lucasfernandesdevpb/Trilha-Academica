"use client";

import { Search } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { DISCIPLINE_NATURE_LABEL, type Discipline } from "@/core/domain";
import { FieldValue } from "@/components/ui/field-value";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import { formatDecimal, plural } from "@/lib/format";
import { countByStatus, filterDisciplines, groupBySection, type StatusFilter } from "./view-model";

const NO_VALUE = (
  <>
    <span aria-hidden className="text-text-muted">
      —
    </span>
    <span className="sr-only">não informado</span>
  </>
);

/** Detalhes que, no celular, vão abaixo do nome (só o que existe). */
const mobileDetails = (d: Discipline) =>
  [
    d.term.status === "found" ? d.term.value : null,
    d.workloadHours.status === "found" ? `${d.workloadHours.value} h` : null,
  ]
    .filter(Boolean)
    .map((part) => ` · ${part}`)
    .join("");

/** Tabela de disciplinas agrupada por seção, com filtro por situação e busca. */
export function DisciplinesTable({ disciplines }: { disciplines: readonly Discipline[] }) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const searchId = useId();
  const counts = useMemo(() => countByStatus(disciplines), [disciplines]);
  const visible = useMemo(() => filterDisciplines(disciplines, { status, query }), [disciplines, status, query]);
  const groups = useMemo(() => groupBySection(visible), [visible]);

  return (
    <section aria-labelledby="disciplinas-titulo" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="disciplinas-titulo" className="text-[1.6rem] leading-tight text-text">
          Componentes curriculares <span className="text-text-muted">({disciplines.length})</span>
        </h2>
        <div className="relative sm:w-72 print:hidden">
          <label htmlFor={searchId} className="sr-only">
            Buscar disciplina por nome ou código
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome ou código"
            className="h-11 w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-muted"
          />
        </div>
      </div>

      <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap gap-2 print:hidden">
        {[{ status: "all" as const, label: "Todas", count: disciplines.length }, ...counts].map((c) => (
          <button
            key={c.status}
            type="button"
            aria-pressed={status === c.status}
            onClick={() => setStatus(c.status)}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors",
              status === c.status
                ? "border-primary bg-primary-soft font-medium text-primary"
                : "border-border bg-surface text-text-muted hover:text-text",
            )}
          >
            {c.label}
            <span className="tabular-nums">{c.count}</span>
          </button>
        ))}
      </div>

      <p aria-live="polite" className="sr-only">
        {plural(visible.length, "disciplina exibida", "disciplinas exibidas")}
      </p>
      {/* Na impressão os filtros somem: avisa quando a lista impressa está filtrada. */}
      {status !== "all" || query.trim() ? (
        <p className="hidden text-xs text-text-muted print:block">
          Lista filtrada ({plural(visible.length, "de", "de")} {disciplines.length}):
          {status !== "all" ? ` situação “${counts.find((c) => c.status === status)?.label ?? status}”` : ""}
          {query.trim() ? ` · busca “${query.trim()}”` : ""}. Para imprimir todas, escolha “Todas” e limpe a busca.
        </p>
      ) : null}

      {groups.length === 0 ? (
        <p className="rounded-md border border-dashed border-border-strong p-6 text-center text-sm text-text-muted">
          Nenhuma disciplina corresponde ao filtro.
        </p>
      ) : (
        groups.map((group) => (
          <div key={group.title} className="overflow-hidden rounded-md border border-border bg-surface">
            <h3 className="bg-surface-muted px-4 py-2 text-xs font-semibold uppercase tracking-wide text-text-muted sm:hidden">
              {group.title}
            </h3>
            {/* Celular: lista (colunas de tabela ficam estreitas demais). */}
            <ul className="divide-y divide-border sm:hidden">
              {group.disciplines.map((d) => (
                <li key={d.id} data-testid="discipline-row" className="px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 font-medium text-text break-words">
                      <FieldValue field={d.name} />
                    </p>
                    <p className="shrink-0 font-semibold tabular-nums text-text">
                      <span className="sr-only">Nota: </span>
                      {d.grade.status === "found" ? formatDecimal(d.grade.value, 1) : NO_VALUE}
                    </p>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="text-xs text-text-muted">
                      <FieldValue field={d.code} compact />
                      {mobileDetails(d)}
                    </p>
                    <StatusBadge status={d.status} raw={d.rawStatus} />
                  </div>
                </li>
              ))}
            </ul>
            <table className="hidden w-full table-fixed text-left text-sm sm:table">
              <caption className="bg-surface-muted px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                {group.title}
              </caption>
              <thead>
                <tr className="border-b border-border text-xs text-text-muted">
                  <th scope="col" className="px-4 py-2 font-medium">
                    Componente
                  </th>
                  <th scope="col" className="w-20 px-2 py-2 font-medium">
                    Período
                  </th>
                  <th scope="col" className="w-14 px-2 py-2 text-right font-medium">
                    CH
                  </th>
                  <th scope="col" className="hidden w-28 px-2 py-2 font-medium md:table-cell">
                    Natureza
                  </th>
                  <th scope="col" className="w-14 px-2 py-2 text-right font-medium">
                    Nota
                  </th>
                  <th scope="col" className="w-48 px-4 py-2 text-right font-medium">
                    Situação
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.disciplines.map((d) => (
                  <tr
                    key={d.id}
                    data-testid="discipline-row"
                    className="border-b border-border last:border-0 align-top"
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-text break-words">
                        <FieldValue field={d.name} />
                      </p>
                      <p className="text-xs text-text-muted">
                        <FieldValue field={d.code} compact />
                      </p>
                    </td>
                    <td className="px-2 py-2.5 tabular-nums text-text">
                      {d.term.status === "found" ? d.term.value : NO_VALUE}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-text">
                      {d.workloadHours.status === "found" ? d.workloadHours.value : NO_VALUE}
                    </td>
                    <td className="hidden px-2 py-2.5 text-text-muted md:table-cell">
                      {d.nature === "unknown"
                        ? d.typeCode.status === "found"
                          ? d.typeCode.value
                          : NO_VALUE
                        : DISCIPLINE_NATURE_LABEL[d.nature]}
                    </td>
                    <td className="px-2 py-2.5 text-right font-medium tabular-nums text-text">
                      {d.grade.status === "found" ? formatDecimal(d.grade.value, 1) : NO_VALUE}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right">
                      <StatusBadge status={d.status} raw={d.rawStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </section>
  );
}

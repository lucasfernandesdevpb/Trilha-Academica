import {
  DISCIPLINE_STATUSES,
  DISCIPLINE_STATUS_LABEL,
  type AcademicHistory,
  type Discipline,
  type DisciplineStatus,
  type Field,
} from "@/core/domain";
import { foldText } from "@/core/extraction";

/**
 * Lógica de apresentação da conferência (sem React): agrupamentos, filtros e contagens.
 * Mantida fora dos componentes para ser testável e reaproveitada pelo dashboard.
 */

export type StatusFilter = "all" | DisciplineStatus;

export interface StatusCount {
  readonly status: DisciplineStatus;
  readonly label: string;
  readonly count: number;
}

/** Contagem por situação, na ordem canônica, só com situações presentes. */
export function countByStatus(disciplines: readonly Discipline[]): StatusCount[] {
  return DISCIPLINE_STATUSES.map((status) => ({
    status,
    label: DISCIPLINE_STATUS_LABEL[status],
    count: disciplines.filter((d) => d.status === status).length,
  })).filter((c) => c.count > 0);
}

export interface DisciplineGroup {
  readonly title: string;
  readonly disciplines: readonly Discipline[];
}

const sectionTitle = (section: Field<string>) => (section.status === "found" ? section.value : "Disciplinas");

/** Agrupa pela seção do histórico, preservando a ordem do documento. */
export function groupBySection(disciplines: readonly Discipline[]): DisciplineGroup[] {
  const groups: { title: string; disciplines: Discipline[] }[] = [];
  for (const d of disciplines) {
    const title = sectionTitle(d.section);
    const last = groups.at(-1);
    if (last && last.title === title) last.disciplines.push(d);
    else groups.push({ title, disciplines: [d] });
  }
  return groups;
}

/** Filtra por situação e por texto (código ou nome, sem acentos/caixa). */
export function filterDisciplines(
  disciplines: readonly Discipline[],
  { status, query }: { status: StatusFilter; query: string },
): Discipline[] {
  const q = foldText(query).trim();
  return disciplines.filter((d) => {
    if (status !== "all" && d.status !== status) return false;
    if (!q) return true;
    const haystack = foldText(
      `${d.code.status === "found" ? d.code.value : ""} ${d.name.status === "found" ? d.name.value : ""}`,
    );
    return haystack.includes(q);
  });
}

/** Indica se o histórico tem algo que o aluno precisa conferir com atenção. */
export const hasReadingIssues = (history: AcademicHistory) =>
  history.warnings.length > 0 || history.stats.skippedRows > 0;

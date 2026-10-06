import type { Discipline, StatusCounts } from "../domain";

/** Contagens por situação. Cada matrícula conta (uma disciplina repetida conta mais de uma vez). */
export function countStatuses(disciplines: readonly Discipline[]): StatusCounts {
  const n = (...statuses: Discipline["status"][]) => disciplines.filter((d) => statuses.includes(d.status)).length;
  const approved = n("approved");
  const failedByGrade = n("failed_grade");
  const failed = n("failed_grade", "failed_attendance", "failed_both");
  return {
    attempts: approved + failed,
    approved,
    failed,
    failedByGrade,
    failedByAttendance: n("failed_attendance", "failed_both"),
    inProgress: n("in_progress"),
    pending: n("pending"),
    locked: n("locked"),
    exempted: n("exempted"),
    other: n("other"),
  };
}

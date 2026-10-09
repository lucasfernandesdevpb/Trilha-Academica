import { DISCIPLINE_STATUS_LABEL, type DisciplineStatus } from "@/core/domain";
import { cn } from "@/lib/cn";

const TONE: Record<DisciplineStatus, string> = {
  approved: "text-success",
  failed_grade: "text-danger",
  failed_attendance: "text-danger",
  failed_both: "text-danger",
  in_progress: "text-info",
  pending: "text-text-muted",
  locked: "text-warning",
  exempted: "text-primary",
  other: "text-text-muted",
};

/** Selo de situação. Mostra o rótulo normalizado; o texto original vai no `title`. */
export function StatusBadge({
  status,
  raw,
  className,
}: {
  status: DisciplineStatus;
  raw?: string;
  className?: string;
}) {
  return (
    <span
      title={raw && raw !== DISCIPLINE_STATUS_LABEL[status] ? `No histórico: ${raw}` : undefined}
      className={cn("inline-flex items-center text-sm font-semibold leading-tight", TONE[status], className)}
    >
      {status === "other" && raw ? raw : DISCIPLINE_STATUS_LABEL[status]}
    </span>
  );
}

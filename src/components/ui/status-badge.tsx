import { DISCIPLINE_STATUS_LABEL, type DisciplineStatus } from "@/core/domain";
import { cn } from "@/lib/cn";

const TONE: Record<DisciplineStatus, string> = {
  approved: "bg-success-soft text-success",
  failed_grade: "bg-danger-soft text-danger",
  failed_attendance: "bg-danger-soft text-danger",
  failed_both: "bg-danger-soft text-danger",
  in_progress: "bg-info-soft text-info",
  pending: "bg-surface-muted text-text-muted",
  locked: "bg-warning-soft text-warning",
  exempted: "bg-primary-soft text-primary",
  other: "bg-surface-muted text-text-muted",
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
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-center text-xs font-medium leading-tight",
        TONE[status],
        className,
      )}
    >
      {status === "other" && raw ? raw : DISCIPLINE_STATUS_LABEL[status]}
    </span>
  );
}

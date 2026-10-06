import { Circle, CircleCheck, CircleDashed, CircleMinus, CircleX, LoaderCircle } from "lucide-react";
import { PIPELINE_STAGES, type StageStatus, type StageStatusMap } from "@/core/pipeline";
import { cn } from "@/lib/cn";

const STATUS_UI: Record<StageStatus, { icon: typeof Circle; className: string; label: string }> = {
  pending: { icon: Circle, className: "text-border-strong", label: "Aguardando" },
  running: { icon: LoaderCircle, className: "text-primary animate-spin", label: "Em andamento" },
  done: { icon: CircleCheck, className: "text-success", label: "Concluída" },
  error: { icon: CircleX, className: "text-danger", label: "Falhou" },
  skipped: { icon: CircleMinus, className: "text-text-muted", label: "Não executada" },
  unavailable: { icon: CircleDashed, className: "text-text-muted", label: "Em breve" },
};

/** Lista visual das etapas do processamento, com estado de cada uma. */
export function ProcessingSteps({ stages }: { stages: StageStatusMap }) {
  return (
    <ol aria-label="Etapas do processamento" className="flex flex-col gap-1">
      {PIPELINE_STAGES.map((stage) => {
        const status = stages[stage.id];
        const ui = STATUS_UI[status];
        const Icon = ui.icon;
        return (
          <li
            key={stage.id}
            data-stage={stage.id}
            data-status={status}
            aria-current={status === "running" ? "step" : undefined}
            className={cn(
              "flex items-start gap-3 rounded-xl px-3 py-2.5",
              status === "running" && "bg-primary-soft",
              status === "error" && "bg-danger-soft",
            )}
          >
            <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", ui.className)} />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm font-medium",
                  status === "pending" || status === "unavailable" ? "text-text-muted" : "text-text",
                )}
              >
                {stage.label}
              </p>
              <p className="text-xs text-text-muted">{stage.description}</p>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                status === "done" && "bg-success-soft text-success",
                status === "error" && "bg-surface text-danger",
                status === "running" && "bg-surface text-primary",
                (status === "pending" || status === "skipped" || status === "unavailable") &&
                  "bg-surface-muted text-text-muted",
              )}
            >
              {ui.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

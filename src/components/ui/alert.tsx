import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "info" | "success" | "warning" | "danger";

const tones: Record<Tone, { box: string; icon: typeof Info }> = {
  info: { box: "bg-info-soft border-info text-text", icon: Info },
  success: { box: "bg-success-soft border-success text-text", icon: CircleCheck },
  warning: { box: "bg-warning-soft border-warning text-text", icon: TriangleAlert },
  danger: { box: "bg-danger-soft border-danger text-text", icon: CircleAlert },
};

const iconColor: Record<Tone, string> = {
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

interface AlertProps {
  tone?: Tone;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
  /** `alert` interrompe leitores de tela (erros); `status` é educado (informações). */
  role?: "alert" | "status";
}

export function Alert({ tone = "info", title, children, actions, className, role }: AlertProps) {
  const { box, icon: Icon } = tones[tone];
  return (
    <div
      role={role ?? (tone === "danger" ? "alert" : "status")}
      className={cn("flex gap-3 rounded-r-md border-l-[3px] p-4", box, className)}
    >
      <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", iconColor[tone])} />
      <div className="min-w-0 flex-1">
        <p className="font-serif text-[1.05rem] font-semibold">{title}</p>
        {children ? <div className="mt-1 text-[0.95rem] text-text-muted">{children}</div> : null}
        {actions ? <div className="mt-3 flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

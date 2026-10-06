import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  headingLevel?: "h1" | "h2";
}

export function EmptyState({ icon: Icon, title, description, action, headingLevel = "h2" }: EmptyStateProps) {
  const Heading = headingLevel;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Icon aria-hidden className="size-8" />
      </span>
      <Heading className="mt-5 text-xl font-semibold text-text sm:text-2xl">{title}</Heading>
      <div className="mt-2 text-sm text-text-muted text-pretty sm:text-base">{description}</div>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

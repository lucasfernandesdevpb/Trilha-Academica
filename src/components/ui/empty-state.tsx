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
      <Icon aria-hidden className="size-9 text-primary" strokeWidth={1.4} />
      <Heading className="mt-4 text-2xl text-text sm:text-[1.75rem]">{title}</Heading>
      <div className="mt-2 text-text-muted text-pretty">{description}</div>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

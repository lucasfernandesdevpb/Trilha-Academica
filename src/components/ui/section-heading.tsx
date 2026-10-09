import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Título de seção numerado, como os capítulos de um trabalho acadêmico: o número em tijolo, o título em serifa
 * e, se houver, uma linha de apresentação. O número é decorativo para leitores de tela (o título basta).
 */
export function SectionHeading({
  id,
  number,
  title,
  children,
  rule = true,
}: {
  id: string;
  /** Fio superior separando da seção anterior (dispense na primeira seção de uma aba). */
  rule?: boolean;
  number?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn("print:break-after-avoid print:break-inside-avoid", rule && "border-t border-border-strong pt-4")}
    >
      <h2 id={id} className="flex items-baseline gap-3 text-[1.6rem] leading-tight text-text">
        {number ? (
          <span aria-hidden className="font-serif text-primary tabular-nums">
            {number}
          </span>
        ) : null}
        {title}
      </h2>
      {children ? <p className="mt-1.5 max-w-3xl text-text-muted text-pretty">{children}</p> : null}
    </div>
  );
}

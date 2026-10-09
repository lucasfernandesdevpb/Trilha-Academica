import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("rounded-md border border-border bg-surface print:break-inside-avoid", className)} {...props} />
  );
}

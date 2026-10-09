import { cn } from "@/lib/cn";

/**
 * Marca do Trilha Acadêmica: telhado em serra (shed) e chaminé, como os da antiga fábrica de tecidos
 * de Rio Tinto, onde a unidade do Campus IV começou a funcionar. Desenho original, em traço.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={cn("size-8 text-primary", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {/* chaminé */}
      <path d="M22.5 27V6.5h3V27" />
      <path d="M22.5 10h3M22.5 12.5h3" strokeWidth={1.1} />
      {/* galpão com telhado em serra */}
      <path d="M3 27V17l5-4v4l5-4v4l5-4v4l4.5-3" />
      <path d="M3 27h26" />
      {/* janelas */}
      <path d="M6.5 23v-2M10.5 23v-2M14.5 23v-2M18.5 23v-2" strokeWidth={1.3} />
    </svg>
  );
}

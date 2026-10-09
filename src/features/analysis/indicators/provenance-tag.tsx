import type { Provenance } from "@/core/domain";
import { cn } from "@/lib/cn";

const UI: Record<Provenance, { label: string; className: string; title: string }> = {
  official: { label: "Oficial", className: "text-success", title: "Valor impresso no seu histórico." },
  calculated: {
    label: "Calculado",
    className: "text-info",
    title: "Contagem ou conta direta a partir dos dados do histórico.",
  },
  estimated: {
    label: "Estimativa",
    className: "text-warning",
    title: "Depende de suposições; pode diferir do valor oficial.",
  },
};

/** Selo de procedência: deixa claro o que é oficial, calculado ou estimado. */
export function ProvenanceTag({ provenance, className }: { provenance: Provenance; className?: string }) {
  const ui = UI[provenance];
  return (
    <span title={ui.title} className={cn("text-xs font-semibold uppercase tracking-[0.08em]", ui.className, className)}>
      {ui.label}
    </span>
  );
}

import type { Provenance } from "@/core/domain";
import { cn } from "@/lib/cn";

const UI: Record<Provenance, { label: string; className: string; title: string }> = {
  official: { label: "Oficial", className: "bg-success-soft text-success", title: "Valor impresso no seu histórico." },
  calculated: {
    label: "Calculado",
    className: "bg-primary-soft text-primary",
    title: "Contagem ou conta direta a partir dos dados do histórico.",
  },
  estimated: {
    label: "Estimativa",
    className: "bg-warning-soft text-warning",
    title: "Depende de suposições; pode diferir do valor oficial.",
  },
};

/** Selo de procedência: deixa claro o que é oficial, calculado ou estimado. */
export function ProvenanceTag({ provenance, className }: { provenance: Provenance; className?: string }) {
  const ui = UI[provenance];
  return (
    <span
      title={ui.title}
      className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", ui.className, className)}
    >
      {ui.label}
    </span>
  );
}

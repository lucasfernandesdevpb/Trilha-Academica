import { cn } from "@/lib/cn";

interface MeterProps {
  /** 0–1 */
  readonly value: number;
  readonly label: string;
  readonly className?: string;
}

/**
 * Medidor (razão contra um limite): trilho num tom claro da MESMA rampa do preenchimento.
 * Desenhado em SVG com largura percentual (atributo), sem estilos inline.
 */
export function Meter({ value, label, className }: MeterProps) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <svg
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      width="100%"
      height="10"
      className={cn("block overflow-visible", className)}
    >
      <rect x="0" y="0" width="100%" height="10" rx="5" className="fill-primary-soft" />
      {pct > 0 ? <rect x="0" y="0" width={`${pct}%`} height="10" rx="5" className="fill-series-1" /> : null}
    </svg>
  );
}

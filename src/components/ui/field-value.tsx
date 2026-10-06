import type { ReactNode } from "react";
import type { Field } from "@/core/domain";

/**
 * Exibe um `Field<T>`: o valor formatado quando encontrado, ou "não encontrado"
 * (com o motivo no `title`) — a interface nunca inventa um valor ausente.
 */
export function FieldValue<T>({
  field,
  format,
  compact = false,
}: {
  field: Field<T>;
  format?: (value: T) => ReactNode;
  /** Espaços apertados: mostra "—" (leitores de tela ouvem "não encontrado"). */
  compact?: boolean;
}) {
  if (field.status === "found") return <>{format ? format(field.value) : String(field.value)}</>;
  if (compact) {
    return (
      <span title={field.reason}>
        <span aria-hidden className="text-text-muted">
          —
        </span>
        <span className="sr-only">não encontrado</span>
      </span>
    );
  }
  return (
    <span className="text-text-muted italic" title={field.reason}>
      não encontrado
    </span>
  );
}

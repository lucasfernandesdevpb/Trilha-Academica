import { found, missing, parseTermId, type Field, type TermId } from "../domain";

/** Marcadores de "sem valor" usados nos históricos ("---", "--", "-", "—"). */
export const isPlaceholder = (text: string): boolean => /^[-–—]{1,4}$/.test(text.trim()) || text.trim() === "";

/**
 * Converte número em formato brasileiro ou internacional. Regras, em ordem:
 *   "60"         → 60        inteiro
 *   "6,5"        → 6.5       decimal com vírgula
 *   "1.860"      → 1860      ponto + exatamente 3 dígitos = separador de milhar
 *   "1.860,5"    → 1860.5    milhar + decimal com vírgula
 *   "6.81"       → 6.81      decimal com ponto
 * Aceita sufixos "%", "h", "horas". Retorna `null` se não for um número completo.
 */
export function parseLocaleNumber(text: string): number | null {
  const t = text.trim().replace(/\s*(%|h|hs|horas?)$/i, "");
  let normalized: string | null = null;
  if (/^\d+$/.test(t)) normalized = t;
  else if (/^\d+,\d+$/.test(t)) normalized = t.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) normalized = t.replace(/\./g, "");
  else if (/^\d{1,3}(\.\d{3})+,\d+$/.test(t)) normalized = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d+\.\d+$/.test(t)) normalized = t;
  return normalized === null ? null : Number(normalized);
}

/** `Field<number>` a partir de um texto de célula; placeholders e textos inválidos viram "missing". */
export function numberField(text: string | undefined, reason = "não informado"): Field<number> {
  if (text === undefined || isPlaceholder(text)) return missing(reason);
  const value = parseLocaleNumber(text);
  return value === null ? missing(`valor ilegível`) : found(value, text);
}

/** `Field<TermId>` a partir de "2023.1" (ou placeholder). */
export function termField(text: string | undefined): Field<TermId> {
  if (text === undefined || isPlaceholder(text)) return missing("sem período");
  const term = parseTermId(text);
  return term ? found(term.id, text) : missing("período ilegível");
}

/** `Field<string>` para textos livres. */
export function textField(text: string | undefined, reason = "não informado"): Field<string> {
  if (text === undefined) return missing(reason);
  const value = text.replace(/\s+/g, " ").trim();
  return value && !isPlaceholder(value) ? found(value, text) : missing(reason);
}

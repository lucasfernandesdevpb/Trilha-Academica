/**
 * `Field<T>` representa um dado que PODE ou NÃO ter sido encontrado no histórico.
 *
 * Regra do projeto: nunca presumir informação ausente. Todo dado extraído do
 * documento é embrulhado em `Field`, para que a interface consiga dizer
 * explicitamente "não encontrado" em vez de exibir um valor inventado.
 */
export type Field<T> =
  | { readonly status: "found"; readonly value: T; readonly raw?: string }
  | { readonly status: "missing"; readonly reason?: string };

export const found = <T>(value: T, raw?: string): Field<T> =>
  raw === undefined ? { status: "found", value } : { status: "found", value, raw };

export const missing = <T = never>(reason?: string): Field<T> =>
  reason === undefined ? { status: "missing" } : { status: "missing", reason };

export const isFound = <T>(field: Field<T>): field is Extract<Field<T>, { status: "found" }> =>
  field.status === "found";

/** Retorna o valor encontrado ou `fallback` (útil apenas para apresentação). */
export const valueOr = <T, F>(field: Field<T>, fallback: F): T | F =>
  field.status === "found" ? field.value : fallback;

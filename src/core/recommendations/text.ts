/** Formatação pt-BR mínima para os textos gerados no core (o core não importa nada de fora dele). */

export const dec = (value: number, digits = 1) =>
  value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const pct = (ratio: number, digits = 1) => `${dec(ratio * 100, digits)}%`;

export const hours = (value: number) => `${Math.round(value).toLocaleString("pt-BR")} h`;

export const pl = (n: number, one: string, many: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;

/** "1,5 ponto", "2,1 pontos" — a concordância segue a parte inteira. */
export const pts = (value: number, digits = 1) =>
  `${dec(value, digits)} ${Math.floor(Math.abs(value)) >= 2 ? "pontos" : "ponto"}`;

export const signed = (value: number, digits = 2) =>
  (value > 0 ? "+" : value < 0 ? "−" : "") + dec(Math.abs(value), digits);

/** "A", "A e B", "A, B e C". */
export function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} e ${items.at(-1)}`;
}

/** Arredondamento decimal estável (evita 6,45 → 6,4999…). */
export const round = (value: number, digits = 1) => {
  const k = 10 ** digits;
  return Math.round((value + Number.EPSILON) * k) / k;
};

export const clamp = (value: number, min = 0, max = 10) => Math.min(max, Math.max(min, value));

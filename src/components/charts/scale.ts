/** Escalas e marcas de eixo — funções puras, sem dependências (testadas em tests/unit/charts). */

export type Scale = (value: number) => number;

/** Escala linear de [d0, d1] para [r0, r1]. Domínio degenerado mapeia para o meio do intervalo. */
export function linearScale([d0, d1]: readonly [number, number], [r0, r1]: readonly [number, number]): Scale {
  if (d1 === d0) return () => (r0 + r1) / 2;
  const k = (r1 - r0) / (d1 - d0);
  return (v) => r0 + (v - d0) * k;
}

/** Passo "bonito" (1, 2, 2,5, 5 × 10ⁿ) para ~`count` divisões. */
export function niceStep(span: number, count: number): number {
  if (span <= 0 || count <= 0) return 1;
  const raw = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  return nice * magnitude;
}

/** Marcas de eixo arredondadas cobrindo [min, max]. Também devolve o domínio expandido até as marcas. */
export function niceTicks(
  min: number,
  max: number,
  count = 5,
  integer = false,
): { ticks: number[]; domain: [number, number] } {
  if (max < min) [min, max] = [max, min];
  if (max === min) max = min + 1;
  let step = niceStep(max - min, count);
  if (integer) step = Math.max(1, Math.round(step));
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step / 1e6; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { ticks, domain: [start, end] };
}

/** Posições de categorias igualmente espaçadas (centro de cada faixa) em [r0, r1]. */
export function bandCenters(count: number, [r0, r1]: readonly [number, number]): { centers: number[]; band: number } {
  if (count <= 0) return { centers: [], band: 0 };
  const band = (r1 - r0) / count;
  return { centers: Array.from({ length: count }, (_, i) => r0 + band * (i + 0.5)), band };
}

/** Quantas categorias pular entre rótulos do eixo X para não colidirem. */
export function labelStride(count: number, band: number, labelWidth: number): number {
  if (band <= 0) return count;
  return Math.max(1, Math.ceil(labelWidth / band));
}

/** Índice da categoria mais próxima de uma coordenada x (para o crosshair). */
export function nearestIndex(x: number, centers: readonly number[]): number {
  let best = 0;
  for (let i = 1; i < centers.length; i++) if (Math.abs(centers[i]! - x) < Math.abs(centers[best]! - x)) best = i;
  return best;
}

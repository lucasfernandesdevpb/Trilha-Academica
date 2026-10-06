import type { Discipline, GradeBin } from "../domain";
import { gradedAttempts } from "./grades";

/**
 * Distribuição das notas finais em faixas de 1 ponto: [0,1), [1,2), …, [9,10].
 * A última faixa inclui o 10. Notas fora de 0–10 já foram descartadas pelo parser.
 */
export function gradeDistribution(disciplines: readonly Discipline[]): GradeBin[] {
  const bins: GradeBin[] = Array.from({ length: 10 }, (_, i) => ({ from: i, to: i + 1, count: 0 }));
  for (const { grade } of gradedAttempts(disciplines)) {
    const index = Math.min(9, Math.max(0, Math.floor(grade)));
    bins[index] = { ...bins[index]!, count: bins[index]!.count + 1 };
  }
  return bins;
}

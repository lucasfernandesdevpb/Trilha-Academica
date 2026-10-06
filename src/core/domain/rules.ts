import type { DisciplineStatus } from "./discipline";

/**
 * Regra de cálculo do CRA.
 * - source "document": lida do texto do próprio histórico (ex.: "serão consideradas ... Aprovado, Dispensado,
 *   Reprovado e Falta" e "CRA = SUM( Média * CH Individual ) / CH Total");
 * - source "generic": regra padrão do aplicativo, usada quando o documento não descreve a sua.
 */
export interface CraRule {
  readonly formula: string;
  readonly statuses: readonly DisciplineStatus[];
  readonly weight: "workload" | "credits";
  readonly source: "document" | "generic";
}

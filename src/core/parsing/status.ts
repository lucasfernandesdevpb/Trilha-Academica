import type { DisciplineStatus } from "../domain";
import { foldText } from "../extraction";

/**
 * Tradução das situações do SIGAA (por extenso e siglas) para o conjunto normalizado.
 * Regras avaliadas em ordem: as mais específicas primeiro ("reprovado por falta"
 * antes de "reprovado"). O texto original é sempre preservado em `rawStatus`.
 */
const STATUS_RULES: readonly (readonly [RegExp, DisciplineStatus])[] = [
  [/^(repmf|repnf|rep\.? ?(media|nota) e falta|reprovad[oa] por (media|nota) e (falta|frequencia))$/, "failed_both"],
  [/^(repf|rep\.? ?falta|reprovad[oa] por (falta|frequencia)|rep\.? ?freq\.?)$/, "failed_attendance"],
  [/^(rep|repn|rep\.? ?(media|nota)|reprovad[oa]( por (media|nota))?)$/, "failed_grade"],
  [/^(apr|aprn|aprovad[oa]( por (media|nota))?)$/, "approved"],
  [/^(matr|matriculad[oa]|em andamento|cursando|em curso)$/, "in_progress"],
  [/^(pendente|a cursar|nao cursad[oa])$/, "pending"],
  [/^(tranc|trancad[oa]|trancamento)$/, "locked"],
  [
    /^(disp|dispensad[oa]|aproveitad[oa]|aproveitamento|equivalencia|cump|cumpriu|cumprido|incorp|incorporad[oa])$/,
    "exempted",
  ],
];

/** Normaliza o texto de situação. Desconhecida → "other" (nunca adivinha). */
export function normalizeStatus(raw: string): DisciplineStatus {
  const folded = foldText(raw).replace(/\s+/g, " ").trim();
  for (const [pattern, status] of STATUS_RULES) if (pattern.test(folded)) return status;
  return "other";
}

/** Verdadeiro se o texto é uma situação reconhecida (usado para validar a coluna "Situação"). */
export const isKnownStatus = (raw: string): boolean => normalizeStatus(raw) !== "other";

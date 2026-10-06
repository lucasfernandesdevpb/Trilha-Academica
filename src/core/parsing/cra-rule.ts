import { found, missing, type CraRule, type DisciplineStatus, type Field } from "../domain";
import { documentText, foldText, type ExtractedDocument } from "../extraction";

/** Termos usados nas regras impressas → situações normalizadas. */
const RULE_TERMS: readonly (readonly [RegExp, readonly DisciplineStatus[]])[] = [
  [/^reprovad[oa]s? por (falta|frequencia)$|^falta$|^faltas$/, ["failed_attendance", "failed_both"]],
  [/^reprovad[oa]s?( por (media|nota))?$/, ["failed_grade", "failed_both"]],
  [/^aprovad[oa]s?$/, ["approved"]],
  [/^(dispensad[oa]s?|aproveitad[oa]s?|cumprid[oa]s?|incorporad[oa]s?)$/, ["exempted"]],
  [/^trancad[oa]s?$/, ["locked"]],
];

/**
 * Lê, do texto do próprio histórico, quais situações entram no CRA e a fórmula.
 * Ex. (UFPB): "Para esse cálculo serão consideradas Disciplinas, Módulos e Atividades com estado
 * Aprovado, Dispensado, Reprovado e Falta." e "CRA = SUM( Média * CH Individual ) / CH Total".
 * Se o documento não descrever a regra, retorna `missing` — a análise usa a regra genérica.
 */
export function parseCraRule(doc: ExtractedDocument): Field<CraRule> {
  const text = documentText(doc);
  const folded = foldText(text).replace(/\s+/g, " ");
  const statusList = /(?:serao|sao) considerad[oa]s .*?com (?:estado|situacao|situacoes|estados) ([a-z ,]+?)\./.exec(
    folded,
  )?.[1];
  if (!statusList) return missing("regra do CRA não descrita no documento");

  const statuses = new Set<DisciplineStatus>();
  const unknownTerms: string[] = [];
  for (const term of statusList
    .split(/,| e /)
    .map((t) => t.trim())
    .filter(Boolean)) {
    const match = RULE_TERMS.find(([pattern]) => pattern.test(term));
    if (match) match[1].forEach((s) => statuses.add(s));
    else unknownTerms.push(term);
  }
  // Regra com termos que não entendemos não é usada: melhor a regra genérica (explícita) do que meia regra.
  if (statuses.size === 0 || unknownTerms.length > 0) return missing("regra do CRA com termos não reconhecidos");

  const formulaLine = text.split("\n").find((line) => /\bCRA\s*=/.test(line));
  return found({
    formula: formulaLine?.trim() ?? "CRA = Σ(nota × carga horária) / Σ carga horária",
    statuses: [...statuses],
    // Peso: créditos só se a própria fórmula falar em créditos; caso contrário, carga horária.
    weight: formulaLine && /credito/.test(foldText(formulaLine)) ? "credits" : "workload",
    source: "document",
  });
}

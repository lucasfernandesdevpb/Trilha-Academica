import type { DisciplineNature } from "../domain";
import { foldText, type ExtractedDocument } from "../extraction";

/**
 * Natureza a partir da DESCRIÇÃO da legenda do próprio documento
 * (ex.: "OB  COMPONENTE CURRICULAR BÁSICO PROFISSIONAL").
 * Ordem importa: "complementar obrigatório" é obrigatório; "complementar optativo" é optativo.
 */
export function natureFromDescription(description: string): DisciplineNature | null {
  const d = foldText(description);
  if (/extracurricular/.test(d)) return "extracurricular";
  if (/equivalente/.test(d)) return "equivalent";
  if (/optativ|eletiv/.test(d)) return "elective";
  if (/flexive|livre/.test(d)) return "flexible";
  if (/obrigatori|basico/.test(d)) return "mandatory";
  return null;
}

/**
 * Lê a seção de legendas: linhas com uma sigla curta seguida de uma descrição de
 * componente curricular. Retorna sigla → natureza. Sem legenda = mapa vazio
 * (as naturezas ficam "unknown": nunca supomos o significado de uma sigla).
 */
export function parseNatureLegend(doc: ExtractedDocument): ReadonlyMap<string, DisciplineNature> {
  const legend = new Map<string, DisciplineNature>();
  for (const page of doc.pages) {
    for (const line of page.lines) {
      const match = /^([A-Z]{2,4})\s+(.*componente.*)$/i.exec(line.text);
      if (!match?.[1] || !match[2]) continue;
      const nature = natureFromDescription(match[2]);
      if (nature) legend.set(match[1].toUpperCase(), nature);
    }
  }
  return legend;
}

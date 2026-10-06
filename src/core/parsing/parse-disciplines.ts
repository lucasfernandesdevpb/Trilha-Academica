import { found, missing, type Discipline, type DisciplineNature, type Field } from "../domain";
import type { ExtractedDocument, TextLine } from "../extraction";
import { normalizeStatus } from "./status";
import { assignCells, cellText, COMPONENT_CODE, detectHeader, type ColumnLayout, type RowCells } from "./table-columns";
import { numberField, termField, textField } from "./values";

export interface DisciplinesParseResult {
  readonly disciplines: Discipline[];
  readonly tables: number;
  readonly skippedRows: number;
  readonly warnings: string[];
}

/** Escala de notas aceita. Valores fora dela são descartados (com aviso), nunca "corrigidos". */
export const GRADE_SCALE = { min: 0, max: 10 } as const;

/** Linha de título de seção acima do cabeçalho (ex.: "PERÍODO 3", "EXTRACURRICULAR"). */
const isSectionTitle = (line: TextLine | undefined): line is TextLine =>
  !!line && line.text.length <= 60 && !line.text.includes(":") && !/\d{4}\.\d/.test(line.text);

/** Tolerâncias da continuação de nome, relativas à altura da fonte. */
const CONTINUATION = { maxXOffset: 0.5, maxGapFactor: 1.6 } as const;

/**
 * Nome longo quebrado na linha de baixo: UM fragmento, alinhado ao início do nome da
 * linha anterior (x) e logo abaixo dela (y). Títulos de seção ("PERÍODO 2", "TOTALIZAÇÃO")
 * ficam centralizados, então não são confundidos com continuação.
 */
function isNameContinuation(line: TextLine, lastRow: { nameX: number; y: number; height: number }): boolean {
  const [only] = line.fragments;
  if (!only || line.fragments.length !== 1) return false;
  const aligned = Math.abs(only.x - lastRow.nameX) <= CONTINUATION.maxXOffset * lastRow.height;
  const close = lastRow.y - line.y <= CONTINUATION.maxGapFactor * lastRow.height;
  return aligned && close && !/:/.test(only.text);
}

/** Separa código e nome quando vêm juntos ("EXA0001 - NOME" ou "1234567 NOME"). */
function splitComponent(text: string): { code?: string; name?: string } {
  const dashed = /^(\S+)\s*[-–]\s+(.+)$/.exec(text);
  if (dashed?.[1] && COMPONENT_CODE.test(dashed[1])) return { code: dashed[1], name: dashed[2] };
  const [first, ...rest] = text.split(/\s+/);
  if (first && COMPONENT_CODE.test(first)) return { code: first, name: rest.join(" ") || undefined };
  return { name: text };
}

function componentOf(cells: RowCells): { code?: string; name?: string } {
  const code = cellText(cells, "code");
  const name = cellText(cells, "name");
  if (code || name) return { code, name };
  const fragments = cells.component ?? [];
  if (fragments.length >= 2 && COMPONENT_CODE.test(fragments[0]!.text)) {
    return {
      code: fragments[0]!.text,
      name: fragments
        .slice(1)
        .map((f) => f.text)
        .join(" "),
    };
  }
  const joined = cellText(cells, "component");
  return joined ? splitComponent(joined) : {};
}

/** Uma linha só é "candidata a disciplina" se a 1ª coluna do cabeçalho tiver conteúdo válido. */
function isRowCandidate(cells: RowCells, layout: ColumnLayout): boolean {
  const first = layout.columns[0]!.key;
  if (first === "component" || first === "code") return !!componentOf(cells).code;
  return !!cellText(cells, first) && Object.keys(cells).length >= 3;
}

export function parseDisciplines(
  doc: ExtractedDocument,
  legend: ReadonlyMap<string, DisciplineNature>,
): DisciplinesParseResult {
  const disciplines: Discipline[] = [];
  const warnings: string[] = [];
  let tables = 0;
  let skippedRows = 0;
  let outOfScaleGrades = 0;
  let layout: ColumnLayout | null = null; // persiste entre páginas (tabela que continua)
  let section: Field<string> = missing("sem seção");

  for (const page of doc.pages) {
    /** Última linha de disciplina lida nesta página: posição do nome e y (para detectar nome quebrado). */
    let lastRow: { nameX: number; y: number; height: number } | null = null;
    page.lines.forEach((line, index) => {
      const header = detectHeader(line);
      if (header) {
        layout = header;
        tables += 1;
        const above = page.lines[index - 1];
        section = isSectionTitle(above) ? found(above.text) : missing("sem seção");
        lastRow = null;
        return;
      }
      if (!layout) return;

      const cells = assignCells(line, layout);
      if (!isRowCandidate(cells, layout)) {
        const last = disciplines.at(-1);
        if (lastRow && last && last.name.status === "found" && isNameContinuation(line, lastRow)) {
          disciplines[disciplines.length - 1] = { ...last, name: found(`${last.name.value} ${line.text}`) };
          lastRow = { ...lastRow, y: line.y };
          return;
        }
        lastRow = null;
        return;
      }

      const { code, name } = componentOf(cells);
      const rawStatus = cellText(cells, "status");
      if (!rawStatus || (!code && !name)) {
        skippedRows += 1;
        lastRow = null;
        return;
      }

      let grade = numberField(cellText(cells, "grade"), "sem nota");
      if (grade.status === "found" && (grade.value < GRADE_SCALE.min || grade.value > GRADE_SCALE.max)) {
        outOfScaleGrades += 1;
        grade = missing("nota fora da escala 0–10");
      }
      const typeCode = textField(cellText(cells, "type"), "sem tipo");
      const attendance = numberField(cellText(cells, "attendance"), "sem frequência");

      disciplines.push({
        id: `p${page.number}-r${disciplines.length + 1}`,
        page: page.number,
        section,
        code: textField(code, "sem código"),
        name: textField(name, "sem nome"),
        term: termField(cellText(cells, "term")),
        workloadHours: numberField(cellText(cells, "workload"), "sem carga horária"),
        credits: numberField(cellText(cells, "credits"), "sem créditos"),
        grade,
        attendancePercent:
          attendance.status === "found" && attendance.value > 100 ? missing("frequência fora de 0–100%") : attendance,
        classGroup: textField(cellText(cells, "classGroup"), "sem turma"),
        status: normalizeStatus(rawStatus),
        rawStatus,
        typeCode,
        nature: typeCode.status === "found" ? (legend.get(typeCode.value.toUpperCase()) ?? "unknown") : "unknown",
      });
      const nameFragment = (cells.name ?? cells.component)?.find((f) => !COMPONENT_CODE.test(f.text));
      lastRow = nameFragment ? { nameX: nameFragment.x, y: line.y, height: nameFragment.height } : null;
    });
  }

  if (skippedRows > 0) {
    warnings.push(`${skippedRows} linha(s) da tabela de disciplinas não puderam ser lidas e foram ignoradas.`);
  }
  if (outOfScaleGrades > 0) {
    warnings.push(`${outOfScaleGrades} nota(s) fora da escala de 0 a 10 foram desconsideradas.`);
  }
  const unknownStatuses = new Set(disciplines.filter((d) => d.status === "other").map((d) => d.rawStatus));
  if (unknownStatuses.size > 0) {
    warnings.push(
      `Situação(ões) não reconhecida(s), mantida(s) como "outra situação": ${[...unknownStatuses].join(", ")}.`,
    );
  }
  return { disciplines, tables, skippedRows, warnings };
}

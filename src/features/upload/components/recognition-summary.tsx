import { valueOr } from "@/core/domain";
import type { RecognitionResult } from "@/core/recognition";

const NOT_FOUND = <span className="text-text-muted italic">não encontrado</span>;

/** Faixas de confiança exibidas ao aluno (o número exato também é mostrado). */
export function confidenceLabel(confidence: number): string {
  if (confidence >= 0.75) return "Alta";
  if (confidence >= 0.5) return "Média";
  return "Baixa";
}

interface Props {
  recognition: RecognitionResult;
  pageCount: number;
}

/** Resumo do que foi reconhecido no documento — sem dados pessoais do aluno. */
export function RecognitionSummary({ recognition, pageCount }: Props) {
  const declared = valueOr(recognition.completeness.declaredTotal, null);
  const rows: [string, React.ReactNode][] = [
    ["Instituição", valueOr(recognition.institution, NOT_FOUND)],
    [
      "Páginas",
      declared === null ? `${pageCount} (sem numeração no rodapé)` : `${pageCount} de ${declared} — completo`,
    ],
    ["Emitido em", valueOr(recognition.issuedAt, NOT_FOUND)],
    [
      "Confiança",
      `${confidenceLabel(recognition.confidence)} (${Math.round(recognition.confidence * 100)}%)`,
    ],
  ];
  return (
    <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]" data-testid="recognition-summary">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-text-muted">{label}</dt>
          <dd className="font-medium text-text">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

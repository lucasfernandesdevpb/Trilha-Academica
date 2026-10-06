import { cn } from "@/lib/cn";
import { SERIES_CLASSES, type SeriesColor, type SeriesKind } from "./series";

/** Chave visual de uma série: espelha a marca (traço para linhas, bloco para barras). */
export function SeriesKey({ color, kind }: { color: SeriesColor; kind: SeriesKind }) {
  if (kind === "rect")
    return <span aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-sm", SERIES_CLASSES[color].bg)} />;
  return (
    <svg aria-hidden width="16" height="8" className="shrink-0">
      <line
        x1="1"
        x2="15"
        y1="4"
        y2="4"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={kind === "dashed" ? "3 3" : undefined}
        className={SERIES_CLASSES[color].stroke}
      />
    </svg>
  );
}

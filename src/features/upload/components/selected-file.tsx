import { FileText, X } from "lucide-react";
import { formatBytes } from "@/lib/format";

interface SelectedFileProps {
  file: File;
  onRemove?: () => void;
}

export function SelectedFile({ file, onRemove }: SelectedFileProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/60 p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-danger-soft text-danger">
        <FileText aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-text" title={file.name} data-testid="selected-file-name">
          {file.name}
        </p>
        <p className="text-xs text-text-muted">PDF · {formatBytes(file.size)}</p>
      </div>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="grid size-9 shrink-0 place-items-center rounded-lg text-text-muted hover:bg-surface hover:text-text"
          aria-label={`Remover arquivo ${file.name}`}
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

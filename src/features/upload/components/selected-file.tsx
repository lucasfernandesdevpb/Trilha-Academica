import { FileText, X } from "lucide-react";
import { formatBytes } from "@/lib/format";

interface SelectedFileProps {
  file: File;
  onRemove?: () => void;
}

export function SelectedFile({ file, onRemove }: SelectedFileProps) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-bg p-3">
      <FileText aria-hidden className="size-6 shrink-0 text-primary" strokeWidth={1.5} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-text" title={file.name} data-testid="selected-file-name">
          {file.name}
        </p>
        <p className="text-sm text-text-muted">PDF · {formatBytes(file.size)}</p>
      </div>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="grid size-11 shrink-0 place-items-center rounded-md text-text-muted hover:bg-surface hover:text-text"
          aria-label={`Remover arquivo ${file.name}`}
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

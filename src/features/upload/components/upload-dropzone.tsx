"use client";

import { FileUp } from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";
import { ACCEPT_ATTRIBUTE, UPLOAD_LIMITS } from "@/core/upload";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/cn";

interface UploadDropzoneProps {
  onFiles: (files: FileList | null) => void;
  disabled?: boolean;
  /** id de um elemento com mensagem de erro associada (acessibilidade). */
  errorId?: string;
}

/**
 * Área de upload com clique, teclado e arrastar-e-soltar.
 * O `<input type="file">` fica visualmente oculto (não `display:none`), então
 * continua focável e acessível a leitores de tela.
 */
export function UploadDropzone({ onFiles, disabled, errorId }: UploadDropzoneProps) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled) onFiles(event.dataTransfer.files);
  };

  return (
    <label
      htmlFor={inputId}
      data-testid="dropzone"
      data-dragging={dragging || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "group relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed px-6 py-10 text-center transition-colors sm:py-12",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        dragging
          ? "border-primary bg-primary-soft"
          : "border-border-strong bg-bg hover:border-primary hover:bg-primary-soft/50",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <FileUp aria-hidden className="size-8 text-primary" strokeWidth={1.4} />
      <span className="font-serif text-lg font-semibold text-text">
        {dragging ? "Pode soltar o arquivo" : "Arraste o PDF para cá"}
      </span>
      <span className="text-text-muted">
        ou <span className="font-semibold text-primary underline underline-offset-4">escolha o arquivo</span> no
        computador
      </span>
      <span id={hintId} className="mt-1 text-sm text-text-muted">
        Somente PDF, até {formatBytes(UPLOAD_LIMITS.maxBytes)}
      </span>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        disabled={disabled}
        aria-describedby={cn(hintId, errorId) || undefined}
        className="sr-only"
        onChange={(e) => {
          onFiles(e.currentTarget.files);
          // Permite selecionar o mesmo arquivo de novo após um erro.
          e.currentTarget.value = "";
        }}
      />
      <span className="sr-only">Selecionar histórico acadêmico em PDF</span>
    </label>
  );
}

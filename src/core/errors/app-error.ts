/**
 * Erros de domínio com código estável. A interface NUNCA mostra `error.message`
 * técnico ao usuário: ela usa `getUserMessage(code)` (mensagens em pt-BR).
 */
export const ERROR_CODES = [
  // Upload / arquivo
  "FILE_MISSING",
  "FILE_EMPTY",
  "FILE_TOO_LARGE",
  "FILE_WRONG_TYPE",
  "FILE_NOT_PDF", // extensão .pdf mas conteúdo não é PDF
  "FILE_READ_FAILED",
  "FILE_MULTIPLE",
  // Leitura do PDF (Etapa 2)
  "PDF_CORRUPTED",
  "PDF_READER_FAILED",
  "PDF_ENCRYPTED",
  "PDF_NO_TEXT",
  "PDF_TOO_MANY_PAGES",
  "PDF_TIMEOUT",
  // Formato / conteúdo (Etapas 2–3)
  "HISTORY_UNRECOGNIZED",
  "HISTORY_INCOMPLETE",
  "HISTORY_OTHER_SYSTEM",
  "HISTORY_PARSE_FAILED",
  // Pipeline
  "PROCESSING_ABORTED",
  "UNEXPECTED",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export class AppError extends Error {
  readonly code: ErrorCode;
  /** Contexto técnico seguro (sem dados pessoais). */
  readonly details?: Readonly<Record<string, string | number | boolean>>;

  constructor(
    code: ErrorCode,
    options?: { cause?: unknown; details?: Readonly<Record<string, string | number | boolean>> },
  ) {
    super(code, options?.cause === undefined ? undefined : { cause: options.cause });
    this.name = "AppError";
    this.code = code;
    this.details = options?.details;
  }
}

export const isAppError = (error: unknown): error is AppError => error instanceof AppError;

/** Normaliza qualquer erro desconhecido em `AppError` (nunca deixa a UI quebrar). */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  if (error instanceof DOMException && error.name === "AbortError") {
    return new AppError("PROCESSING_ABORTED", { cause: error });
  }
  return new AppError("UNEXPECTED", { cause: error });
}

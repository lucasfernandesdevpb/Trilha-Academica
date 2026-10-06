import { AppError } from "../errors/app-error";
import { ACCEPTED_FORMATS, UPLOAD_LIMITS, type AcceptedFormat } from "./constants";

/**
 * Descrição mínima de um arquivo, independente do browser (`File`) — permite
 * testar as regras sem DOM e reaproveitá-las num backend no futuro.
 */
export interface FileDescriptor {
  readonly name: string;
  readonly size: number;
  readonly type: string;
}

export interface ValidatedFile {
  readonly format: AcceptedFormat["id"];
  readonly name: string;
  readonly size: number;
}

const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
};

/**
 * Validação rápida por metadados (nome, tamanho, MIME). Não lê o conteúdo.
 * Lança `AppError` com código específico para cada falha.
 */
export function validateFileMetadata(file: FileDescriptor): AcceptedFormat {
  const ext = extensionOf(file.name);
  const format = ACCEPTED_FORMATS.find((f) => f.extensions.includes(ext));
  if (!format) {
    throw new AppError("FILE_WRONG_TYPE", { details: { extension: ext || "(nenhuma)" } });
  }
  const mime = file.type.toLowerCase();
  if (!format.mimeTypes.includes(mime)) {
    throw new AppError("FILE_WRONG_TYPE", { details: { mime } });
  }
  if (file.size <= 0) throw new AppError("FILE_EMPTY");
  if (file.size > UPLOAD_LIMITS.maxBytes) {
    throw new AppError("FILE_TOO_LARGE", { details: { size: file.size } });
  }
  return format;
}

/**
 * Confere a assinatura do arquivo. A especificação de PDF permite lixo antes do
 * cabeçalho, então procuramos `%PDF-` nos primeiros bytes (não só no byte 0).
 */
export function hasValidSignature(head: Uint8Array, format: AcceptedFormat): boolean {
  const text = new TextDecoder("latin1").decode(head.subarray(0, UPLOAD_LIMITS.signatureProbeBytes));
  return text.includes(format.signature);
}

/** Lê os primeiros bytes de um `Blob` (File). */
async function readHead(blob: Blob): Promise<Uint8Array> {
  try {
    const slice = blob.slice(0, UPLOAD_LIMITS.signatureProbeBytes);
    return new Uint8Array(await slice.arrayBuffer());
  } catch (cause) {
    throw new AppError("FILE_READ_FAILED", { cause });
  }
}

/** Validação completa: metadados + assinatura do conteúdo. */
export async function validateFile(file: FileDescriptor & Blob): Promise<ValidatedFile> {
  const format = validateFileMetadata(file);
  const head = await readHead(file);
  if (!hasValidSignature(head, format)) throw new AppError("FILE_NOT_PDF");
  return { format: format.id, name: file.name, size: file.size };
}

/** Valida a seleção do usuário (lista vazia, múltiplos arquivos). */
export function pickSingleFile<T>(files: ArrayLike<T> | null | undefined): T {
  if (!files || files.length === 0) throw new AppError("FILE_MISSING");
  if (files.length > 1) throw new AppError("FILE_MULTIPLE");
  return files[0] as T;
}

/**
 * Regras de aceitação de arquivos. Centralizadas para evitar "valores mágicos"
 * espalhados pela UI. Para aceitar novos formatos no futuro (ex.: imagens com OCR),
 * adicione uma entrada em `ACCEPTED_FORMATS` e um detector de assinatura.
 */
export const UPLOAD_LIMITS = {
  /** 10 MB — um histórico do SIGAA costuma ter < 500 KB. */
  maxBytes: 10 * 1024 * 1024,
  /** Bytes iniciais lidos para checar a assinatura do arquivo. */
  signatureProbeBytes: 1024,
} as const;

export interface AcceptedFormat {
  readonly id: "pdf";
  readonly label: string;
  readonly extensions: readonly string[];
  /** MIME types aceitos. String vazia = navegador não informou (aceito; a assinatura decide). */
  readonly mimeTypes: readonly string[];
  /** Assinatura ("magic bytes") que deve aparecer no início do arquivo. */
  readonly signature: string;
}

export const ACCEPTED_FORMATS: readonly AcceptedFormat[] = [
  {
    id: "pdf",
    label: "PDF",
    extensions: [".pdf"],
    mimeTypes: ["application/pdf", "application/x-pdf", "application/octet-stream", ""],
    signature: "%PDF-",
  },
];

/** Valor para o atributo `accept` do `<input type="file">`. */
export const ACCEPT_ATTRIBUTE = ACCEPTED_FORMATS.flatMap((f) => [
  ...f.extensions,
  ...f.mimeTypes.filter((m) => m.startsWith("application/pdf")),
]).join(",");

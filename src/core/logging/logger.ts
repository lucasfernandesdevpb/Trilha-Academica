/**
 * Logger com política de privacidade embutida.
 *
 * - Aceita apenas um nome de evento e metadados primitivos (código de erro,
 *   duração, tamanho do arquivo...). NÃO aceita objetos arbitrários, de modo
 *   que nomes, matrículas, notas ou texto do PDF não "vazem" por acidente.
 * - Chaves conhecidas por conter dado pessoal são descartadas.
 * - Em produção não escreve nada no console; um destino (ex.: telemetria
 *   anônima) pode ser plugado via `setLogSink` no futuro.
 */
export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogMeta = Readonly<Record<string, string | number | boolean>>;
export type LogSink = (level: LogLevel, event: string, meta: LogMeta) => void;

const BLOCKED_KEYS = /(name|nome|matricula|registration|cpf|email|text|texto|grade|nota|file|arquivo)/i;

const consoleSink: LogSink = (level, event, meta) => {
  if (process.env.NODE_ENV === "production") return;
  console[level === "debug" ? "log" : level](`[app] ${event}`, meta);
};

let sink: LogSink = consoleSink;

export function setLogSink(next: LogSink): void {
  sink = next;
}

export function sanitizeMeta(meta: LogMeta = {}): LogMeta {
  return Object.fromEntries(Object.entries(meta).filter(([key]) => !BLOCKED_KEYS.test(key)));
}

export function logEvent(level: LogLevel, event: string, meta?: LogMeta): void {
  sink(level, event, sanitizeMeta(meta));
}

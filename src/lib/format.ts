const UNITS = ["B", "KB", "MB", "GB"] as const;

/** Formata bytes em pt-BR (ex.: 1536 → "1,5 KB"). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 100 ? 0 : 1;
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: digits, minimumFractionDigits: 0 })} ${UNITS[unit]}`;
}

/** Número em pt-BR com casas decimais fixas (ex.: 8.2 → "8,2"; 7.45 → "7,45"). */
export function formatDecimal(value: number, digits = 1): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** Horas em pt-BR (ex.: 3000 → "3.000 h"). */
export function formatHours(value: number): string {
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`;
}

/** Proporção 0–1 em porcentagem pt-BR (ex.: 0.913 → "91%"; com casas: "91,3%"). */
export function formatPercent(value: number, digits = 0): string {
  return `${(value * 100).toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}

/** Número com sinal explícito (ex.: 0.154 → "+0,15"). */
export function formatSigned(value: number, digits = 2): string {
  const formatted = formatDecimal(Math.abs(value), digits);
  return value > 0 ? `+${formatted}` : value < 0 ? `−${formatted}` : formatted;
}

/** Flexão de número em pt-BR: plural(1, "aprovação", "aprovações") → "1 aprovação". */
export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count.toLocaleString("pt-BR")} ${count === 1 ? singular : pluralForm}`;
}

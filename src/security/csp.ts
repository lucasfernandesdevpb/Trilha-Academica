/**
 * Content-Security-Policy do aplicativo (fonte única, testada em unidade e E2E).
 *
 * - script-src: nonce por requisição + 'strict-dynamic' (sem 'unsafe-inline').
 * - style-src: nonce em produção. Em desenvolvimento o Next injeta estilos sem nonce.
 * - connect-src 'self': o navegador não consegue enviar dados para domínios de terceiros
 *   (defesa em profundidade da promessa "o histórico não sai do seu dispositivo").
 * - worker-src 'self' blob:: o leitor de PDF (pdf.js) roda num Web Worker.
 */
export function buildContentSecurityPolicy({ nonce, isDev }: { nonce: string; isDev: boolean }): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

import { NextResponse, type NextRequest } from "next/server";
import { buildContentSecurityPolicy } from "./security/csp";

/**
 * Gera um nonce novo por requisição e aplica a Content-Security-Policy.
 *
 * Com nonce + 'strict-dynamic', só executam scripts emitidos pelo próprio Next
 * (que recebem o nonce automaticamente) e os que eles carregarem. Um script
 * injetado por XSS não executa — sem precisar de 'unsafe-inline'.
 */
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = buildContentSecurityPolicy({ nonce, isDev: process.env.NODE_ENV === "development" });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Páginas apenas: API, arquivos estáticos e prefetches não precisam de nonce.
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};

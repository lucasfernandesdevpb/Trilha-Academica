/**
 * Health-check da API. Ponto de partida da camada de backend, que no futuro
 * receberá autenticação, histórico salvo e integrações. Nenhum dado de aluno passa por aqui.
 */
export function GET() {
  return Response.json(
    { status: "ok", service: "trilha-academica", version: process.env.npm_package_version ?? "0.1.0" },
    { headers: { "Cache-Control": "no-store" } },
  );
}

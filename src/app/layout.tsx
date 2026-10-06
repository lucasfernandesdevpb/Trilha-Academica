import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { APP_NAME } from "@/components/layout/nav-links";
import { AnalysisSessionProvider } from "@/features/session/analysis-session";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${APP_NAME} — análise do seu histórico do SIGAA`, template: `%s · ${APP_NAME}` },
  description:
    "Envie seu histórico acadêmico do SIGAA em PDF e veja indicadores, gráficos e recomendações sobre o seu desempenho.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0c111c" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Renderização por requisição: necessária para aplicar o nonce da CSP (ver src/proxy.ts).
  await connection();
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#conteudo"
          className="print:hidden sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Pular para o conteúdo
        </a>
        <AnalysisSessionProvider>
          <SiteHeader />
          <main id="conteudo" tabIndex={-1} className="flex flex-1 flex-col outline-none">
            {children}
          </main>
          <SiteFooter />
        </AnalysisSessionProvider>
      </body>
    </html>
  );
}

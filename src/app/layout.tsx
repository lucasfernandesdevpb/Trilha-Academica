import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import "@fontsource-variable/source-sans-3";
import "@fontsource-variable/source-sans-3/wght-italic.css";
import "@fontsource-variable/source-serif-4/opsz.css";
import "@fontsource-variable/source-serif-4/opsz-italic.css";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { APP_NAME } from "@/components/layout/nav-links";
import { AnalysisSessionProvider } from "@/features/session/analysis-session";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${APP_NAME} — uma leitura do seu histórico do SIGAA`, template: `%s · ${APP_NAME}` },
  description:
    "Uma leitura cuidadosa do histórico acadêmico emitido pelo SIGAA: coeficiente, períodos, componentes curriculares e o caminho até a integralização. Feito no Campus IV da UFPB, em Rio Tinto.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4efe4" },
    { media: "(prefers-color-scheme: dark)", color: "#15130f" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Renderização por requisição: necessária para aplicar o nonce da CSP (ver src/proxy.ts).
  await connection();
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#conteudo"
          className="print:hidden sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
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

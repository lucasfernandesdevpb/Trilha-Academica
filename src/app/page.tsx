import { ChartColumnBig, FileSearch, Lightbulb, Lock, ShieldCheck, Upload } from "lucide-react";
import Link from "next/link";
import { UploadPanel } from "@/features/upload";

const HOW_IT_WORKS = [
  { icon: Upload, title: "Envie o PDF", text: "Use o histórico emitido pelo SIGAA, sem editar." },
  { icon: FileSearch, title: "Leitura automática", text: "Identificamos disciplinas, notas, períodos e situações." },
  { icon: ChartColumnBig, title: "Dashboard", text: "CRA, aprovações, evolução por período e progresso no curso." },
  { icon: Lightbulb, title: "Recomendações", text: "Pontos fortes e de atenção, baseados só nos seus dados." },
] as const;

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[1fr_minmax(0,30rem)] lg:items-start lg:gap-12 lg:pt-20">
        <div className="lg:pt-8">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
            <ShieldCheck aria-hidden className="size-3.5" />
            Processado no seu navegador
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-text text-balance sm:text-4xl lg:text-5xl">
            Envie seu histórico acadêmico
          </h1>
          <p className="mt-4 max-w-xl text-base text-text-muted text-pretty sm:text-lg">
            Faça upload do seu histórico do SIGAA em PDF para descobrir como está seu desempenho acadêmico — com
            indicadores claros, gráficos e recomendações feitas para você.
          </p>
          <ul className="mt-6 flex flex-col gap-2 text-sm text-text-muted">
            <li className="flex items-start gap-2">
              <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              <span>O arquivo não é enviado para servidores nem armazenado.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              <span>
                Nada é presumido: dados ausentes são sinalizados.{" "}
                <Link
                  href="/privacidade"
                  className="font-medium text-primary underline underline-offset-4 hover:no-underline"
                >
                  Como tratamos seus dados
                </Link>
              </span>
            </li>
          </ul>
        </div>
        <UploadPanel />
      </section>

      <section aria-labelledby="como-funciona" className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 id="como-funciona" className="text-xl font-semibold text-text sm:text-2xl">
            Como funciona
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-2xl border border-border bg-bg p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">Passo {i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold text-text">{title}</h3>
                <p className="mt-1 text-sm text-text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

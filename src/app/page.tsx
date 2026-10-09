import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { UploadPanel } from "@/features/upload";

const METHOD = [
  {
    title: "O documento",
    text: "Você envia o histórico em PDF tal como o SIGAA o emite — sem editar, sem converter, sem digitar nada.",
  },
  {
    title: "A leitura",
    text: "Identificamos os componentes curriculares, as notas, as situações e os períodos letivos, respeitando a forma como o histórico foi impresso.",
  },
  {
    title: "Os indicadores",
    text: "Calculamos o que o documento permite calcular, sempre separando o que é oficial do que é cálculo nosso ou estimativa.",
  },
  {
    title: "As observações",
    text: "Por fim, algumas observações sobre o percurso — pontos de atenção, planejamento, trajetória e pontos fortes —, cada uma com os dados que a sustentam.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1fr_minmax(0,30rem)] lg:items-start lg:gap-14 lg:pt-16">
        <div className="lg:pt-6">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-primary">Feito no Campus IV da UFPB</p>
          <h1 className="mt-3 text-[2.25rem] leading-[1.1] text-text sm:text-5xl">
            Uma leitura atenta do seu histórico acadêmico
          </h1>
          <div className="mt-6 max-w-xl space-y-4 font-serif text-lg leading-relaxed text-text-muted text-pretty">
            <p>
              Envie o histórico que você emite no SIGAA. A Trilha lê, período por período, as suas notas, os componentes
              curriculares e a carga horária, e devolve um retrato do seu percurso: o coeficiente, o que já foi
              integralizado e o que ainda falta.
            </p>
            <p>
              Tudo acontece no seu navegador. O arquivo não é enviado a servidor nenhum, e nada aqui é inventado: quando
              um dado não está no documento, dizemos que ele não foi encontrado.
            </p>
          </div>
          <p className="mt-6">
            <Link
              href="/privacidade"
              className="inline-flex items-center gap-1.5 font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
            >
              Como cuidamos dos seus dados
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </p>
        </div>
        <UploadPanel />
      </section>

      <section aria-labelledby="como-funciona" className="border-t border-border-strong bg-surface">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,18rem)_1fr] lg:gap-14">
          <div>
            <h2 id="como-funciona" className="text-[1.75rem] text-text">
              Como a leitura é feita
            </h2>
            <p className="mt-3 text-text-muted text-pretty">
              Pensado a partir da rotina do Campus IV, em Rio Tinto e Mamanguape — mas funciona com o histórico de
              qualquer instituição que use o SIGAA.
            </p>
          </div>
          <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {METHOD.map(({ title, text }, i) => (
              <li key={title} className="border-t border-border-strong pt-4">
                <p className="font-serif text-3xl text-primary tabular-nums" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-1 text-xl text-text">
                  <span className="sr-only">{i + 1}. </span>
                  {title}
                </h3>
                <p className="mt-2 text-text-muted text-pretty">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

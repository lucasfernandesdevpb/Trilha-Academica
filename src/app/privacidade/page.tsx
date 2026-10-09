import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Como o seu histórico acadêmico é tratado.",
};

const ITEMS = [
  {
    title: "A leitura acontece no seu navegador",
    text: "O PDF é lido e analisado no seu próprio dispositivo. O arquivo não é enviado a servidor nenhum — nem nosso, nem de terceiros.",
  },
  {
    title: "Nada fica guardado",
    text: "Não guardamos o arquivo nem os dados extraídos: nem em servidor, nem em cookies, nem no armazenamento do navegador.",
  },
  {
    title: "A análise some ao recarregar",
    text: "Os resultados ficam só na memória desta aba. Ao recarregar ou fechar a página, eles são descartados.",
  },
  {
    title: "Imprimir ou salvar em PDF",
    text: "Se você quiser guardar a análise, o botão “Imprimir ou salvar PDF” usa a impressão do seu próprio navegador: o arquivo é gerado no seu dispositivo e nada é enviado. Ele inclui o seu nome e a sua matrícula (na seção Dados lidos) — guarde-o com o mesmo cuidado que o histórico.",
  },
  {
    title: "Lemos só o necessário",
    text: "Do histórico aproveitamos os dados acadêmicos: curso, componentes curriculares, notas, situações e CRA. Nome e matrícula aparecem apenas para você conferir a leitura. CPF, filiação, data e local de nascimento não são interpretados, guardados nem exibidos — o texto completo do PDF existe só na memória da aba, durante a leitura.",
  },
  {
    title: "Registros sem dados pessoais",
    text: "Os registros técnicos, usados para corrigir erros, contêm apenas códigos de erro e tempos de processamento — nunca nome, matrícula, notas ou o conteúdo do histórico.",
  },
  {
    title: "Sem inteligência artificial externa",
    text: "Esta versão não envia o seu histórico a serviços de IA. Se um recurso assim existir no futuro, ele será opcional e pedirá o seu consentimento explícito.",
  },
  {
    title: "Ferramenta independente",
    text: "O Trilha Acadêmica não tem vínculo oficial com a UFPB nem com o SIGAA. Os índices oficiais são sempre os do seu histórico.",
  },
] as const;

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.12em] text-primary">Privacidade</p>
      <h1 className="mt-3 text-[2.25rem] leading-tight text-text sm:text-5xl">Como cuidamos dos seus dados</h1>
      <p className="mt-6 font-serif text-lg leading-relaxed text-text-muted text-pretty">
        Um histórico acadêmico traz informações pessoais. Por isso, o aplicativo foi pensado para precisar do mínimo
        possível delas — e para não guardar nada.
      </p>
      <ol className="mt-10 border-t border-border-strong">
        {ITEMS.map(({ title, text }, i) => (
          <li
            key={title}
            className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-border py-5 sm:grid-cols-[3.5rem_1fr]"
          >
            <span className="font-serif text-2xl text-primary tabular-nums" aria-hidden>
              {i + 1}.
            </span>
            <div>
              <h2 className="text-xl text-text">{title}</h2>
              <p className="mt-1.5 text-text-muted text-pretty">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

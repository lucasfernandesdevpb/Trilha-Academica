import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, AUTHOR } from "@/components/layout/nav-links";

export const metadata: Metadata = {
  title: "Sobre",
  description: "De onde vem o Trilha Acadêmica: um projeto feito no Campus IV da UFPB, em Rio Tinto (PB).",
};

const IS_AND_ISNT = [
  [
    "É uma ferramenta de leitura.",
    "Organiza e interpreta o que o seu histórico já diz, sem acrescentar nada que não esteja nele.",
  ],
  [
    "Não é um documento oficial.",
    "Os índices oficiais, como o CRA, são sempre os impressos no histórico. Quando calculamos ou estimamos algo, a tela diz isso, com a fórmula.",
  ],
  [
    "Não substitui a coordenação do curso.",
    "As observações são pontos de partida para uma conversa com a coordenação ou com a orientação acadêmica, não decisões.",
  ],
  ["Não tem vínculo com a UFPB nem com o SIGAA.", "É um projeto independente, feito por um estudante."],
] as const;

const REFERENCES = [
  {
    text: (
      <>
        BRASIL. Ministério do Meio Ambiente. Cadastro Nacional de Unidades de Conservação.{" "}
        <i>Área de Proteção Ambiental da Barra do Rio Mamanguape</i>. Criada pelo Decreto nº 924, de 10 de setembro de
        1993.
      </>
    ),
    href: "https://cnuc-backend.mma.gov.br/api/v1/report/uc/7",
  },
  {
    text: (
      <>
        JORNAL DA PARAÍBA. Encalhes de filhotes de peixes-bois-marinhos no Nordeste têm relação com perda de áreas de
        manguezal e estuário. <i>Jornal da Paraíba</i>, 8 jun. 2022.
      </>
    ),
    href: "https://jornaldaparaiba.com.br/meio-ambiente/2022/06/08/encalhes-de-filhotes-de-peixes-bois-marinhos-no-nordeste-tem-relacao-com-perda-de-areas-de-manguezal-e-estuario",
  },
  {
    text: (
      <>
        UNIVERSIDADE FEDERAL DA PARAÍBA. Centro de Ciências Aplicadas e Educação. <i>CCAE 10 anos</i>. Rio Tinto;
        Mamanguape: UFPB/CCAE, [2016?]. Documento institucional.
      </>
    ),
    href: "https://www.cear.ufpb.br/secretariado/contents/documentos/pessoas/ccae-10-anos.pdf",
  },
  {
    text: (
      <>
        VALE, Eltern Campina. Os usos da Justiça na busca por direitos: estratégias de reivindicação operária na
        cidade-fábrica Rio Tinto (Paraíba, 1959-1964). <i>Revista Mundos do Trabalho</i>, Florianópolis, v. 2, n. 3, p.
        261-280, jan./jul. 2010.
      </>
    ),
    href: "https://periodicos.ufsc.br/index.php/mundosdotrabalho/article/view/1984-9222.2010v2n3p261",
  },
] as const;

const linkClass = "text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary";

export default function AboutPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.12em] text-primary">Sobre o projeto</p>
      <h1 className="mt-3 text-[2.25rem] leading-tight text-text sm:text-5xl">Um histórico lido com calma</h1>

      <div className="mt-8 space-y-5 font-serif text-lg leading-relaxed text-text text-pretty">
        <p>
          Todo estudante, em algum momento do curso, faz a mesma pergunta: afinal, como eu estou indo? O histórico do
          SIGAA tem a resposta — mas espalhada por páginas de tabelas, siglas e códigos. O {APP_NAME} tenta ler esse
          documento com cuidado e devolver um retrato claro e honesto do percurso: o que já foi feito, o que ainda falta
          e onde vale prestar atenção.
        </p>
        <p>
          O projeto foi feito por {AUTHOR.name}, {AUTHOR.affiliation}, em {AUTHOR.place}.
        </p>
      </div>

      <section aria-labelledby="lugar" className="mt-14">
        <h2 id="lugar" className="text-[1.75rem] text-text">
          O lugar de onde ele vem
        </h2>
        <div className="mt-4 space-y-5 font-serif text-lg leading-relaxed text-text text-pretty">
          <p>
            O Campus IV da UFPB é o Centro de Ciências Aplicadas e Educação (CCAE), que começou suas atividades em
            outubro de 2006, com unidades em Rio Tinto e em Mamanguape, no Litoral Norte da Paraíba. Em Rio Tinto, a
            unidade funcionou primeiro numa antiga fábrica de tecidos, até ganhar sede própria, em 2009.
          </p>
          <p>
            Não é um detalhe qualquer. Rio Tinto foi construída entre 1917 e 1924 como uma cidade-fábrica, em volta da
            Companhia de Tecidos Rio Tinto, da família Lundgren — que era dona também das casas onde moravam os
            operários. A fábrica fechou em 1990, mas os galpões, a chaminé e a vila continuam desenhando a cidade.
          </p>
          <p>
            Ali perto, o rio Mamanguape encontra o mar entre manguezais protegidos pela Área de Proteção Ambiental da
            Barra do Rio Mamanguape, criada em 1993, que apoia o trabalho de conservação do peixe-boi-marinho.
          </p>
          <p>
            As cores e os desenhos deste site vêm desse lugar: o tom de tijolo das construções da antiga cidade-fábrica,
            o verde do mangue e o azul do estuário. O desenho no rodapé é uma versão livre dessa paisagem — o mangue, a
            fábrica com seu telhado em serra e a chaminé, uma torre de igreja e as casas da vila, à beira do rio.
          </p>
        </div>
      </section>

      <section aria-labelledby="o-que-e" className="mt-14">
        <h2 id="o-que-e" className="text-[1.75rem] text-text">
          O que ele é — e o que não é
        </h2>
        <dl className="mt-4 divide-y divide-border border-y border-border">
          {IS_AND_ISNT.map(([term, text]) => (
            <div key={term} className="py-4 sm:grid sm:grid-cols-[16rem_1fr] sm:gap-6">
              <dt className="font-serif text-lg font-semibold text-text">{term}</dt>
              <dd className="mt-1 text-text-muted sm:mt-0">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-text-muted">
          Para saber como o arquivo é tratado, veja a página de{" "}
          <Link href="/privacidade" className={linkClass}>
            privacidade
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="referencias" className="mt-14">
        <h2 id="referencias" className="text-[1.75rem] text-text">
          Referências
        </h2>
        <ul className="mt-4 space-y-3 text-[0.95rem] text-text-muted">
          {REFERENCES.map((ref) => (
            <li key={ref.href} className="pl-6 -indent-6">
              {ref.text} Disponível em:{" "}
              <a href={ref.href} className={`${linkClass} break-all`} rel="noopener noreferrer" target="_blank">
                {ref.href.replace(/^https?:\/\//, "")}
              </a>
              .
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

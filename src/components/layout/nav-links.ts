/** Rotas principais. Novas seções (login, planejamento, simulações) entram aqui. */
export const NAV_LINKS = [
  { href: "/", label: "Início" },
  { href: "/analise", label: "Minha análise" },
  { href: "/sobre", label: "Sobre" },
  { href: "/privacidade", label: "Privacidade" },
] as const;

export const APP_NAME = "Trilha Acadêmica";

/** Assinatura do projeto (rodapé e página Sobre). Altere aqui para mudar em todo o site. */
export const AUTHOR = {
  name: "Lucas Fernandes Campos Lira",
  affiliation: "estudante da UFPB, Campus IV",
  place: "Rio Tinto, Paraíba",
} as const;

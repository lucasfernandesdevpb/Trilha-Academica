# Trilha Acadêmica

**Uma aplicação web que transforma o histórico acadêmico do SIGAA em informação útil para o estudante decidir — com
todo o processamento feito no navegador, sem enviar o arquivo a nenhum servidor.**

🔗 **Demonstração:** [sigaa-analisador.vercel.app](https://sigaa-analisador.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss)
![Testes](https://img.shields.io/badge/testes-411_unit_%2B_113_E2E-2b6649)
![Deploy](https://img.shields.io/badge/deploy-Vercel-black?logo=vercel)

![Página inicial do Trilha Acadêmica](docs/screenshots/inicio.png)

> Projeto desenvolvido como Trabalho de Conclusão de Curso em **Sistemas de Informação** (UFPB – Campus IV, Rio Tinto),
> sob orientação da Profa. Adriana Clericuzi. Ferramenta independente, sem vínculo oficial com o SIGAA ou com a UFPB.
> Todas as imagens deste repositório usam um **histórico fictício**.

---

## O problema

O histórico do SIGAA registra tudo, mas foi feito para a secretaria: códigos, siglas e situações abreviadas tornam
difícil responder perguntas simples, como _“estou indo bem?”_, _“vou me formar no prazo?”_ ou _“onde preciso
melhorar?”_. Na avaliação com estudantes, **74% dos participantes** analisavam o próprio histórico raramente ou no
máximo uma vez por semestre.

## A solução

O estudante envia o PDF do histórico exatamente como o SIGAA emite e, em poucos segundos, recebe:

- **Panorama** com CRA, progresso no curso e números-chave — cada valor marcado como **Oficial**, **Calculado** ou
  **Estimativa**;
- **Gráficos por período** (evolução das notas, resultados e distribuição), cada um com tabela equivalente e navegação
  por teclado;
- **Nota de desempenho de 0 a 10**, com a conta à vista, categoria por categoria;
- **Observações sobre o percurso** (pontos de atenção, planejamento, trajetória e pontos fortes), cada uma com as
  evidências do próprio histórico;
- **Relatório para imprimir ou salvar em PDF**.

Quando um dado não está no documento, o app mostra “não encontrado” — **nada é presumido**.

| Panorama | Gráficos por período |
|---|---|
| ![Panorama com CRA e progresso](docs/screenshots/panorama.png) | ![Gráficos de evolução](docs/screenshots/graficos.png) |

| Nota de desempenho | Observações com evidências |
|---|---|
| ![Nota de desempenho com a conta](docs/screenshots/nota.png) | ![Observações sobre o percurso](docs/screenshots/observacoes.png) |

| Leitura em etapas | Erros claros | Celular, tema escuro |
|---|---|---|
| ![Etapas da leitura](docs/screenshots/leitura.png) | ![Mensagem para PDF que não é histórico](docs/screenshots/erro.png) | ![Página inicial no celular](docs/screenshots/celular-escuro.png) |

---

## Destaques técnicos

- **Privacidade por arquitetura.** Todo o pipeline roda no cliente: o PDF não trafega e não é armazenado. A CSP
  (`connect-src 'self'`, nonce por requisição) impede tecnicamente o envio de dados a terceiros, e o logger bloqueia
  dados pessoais por construção.
- **Extração de PDF robusta.** Históricos do SIGAA são gerados pelo JasperReports, que grava o texto fora da ordem de
  leitura. O app extrai o texto **com coordenadas** (pdf.js em Web Worker), reconstrói as linhas e localiza as colunas a
  partir do cabeçalho de cada tabela.
- **Domínio que não inventa dados.** Todo valor extraído é `Field<T>` (`found(valor)` ou `missing(motivo)`), e cada
  indicador carrega sua procedência. O CRA recalculado traz a fórmula usada e nunca é apresentado como oficial.
- **Arquitetura em camadas verificada pelo linter.** `app → features → services → core`; o núcleo é TypeScript puro,
  sem React ou Next, e o ESLint (`no-restricted-imports`) falha se a regra for quebrada.
- **Gráficos próprios em SVG**, sem biblioteca: controle total de acessibilidade, CSP e tema claro/escuro.
- **Compatibilidade real entre navegadores.** Inclui a correção de uma falha do pdf.js 6 no Safari (falta de
  iteração assíncrona de `ReadableStream`), coberta por teste de regressão que simula o navegador.

## Stack

| Camada | Tecnologia |
|---|---|
| Front-end | Next.js 16 (App Router), React 19, TypeScript (strict) |
| Estilo | Tailwind CSS 4 com tokens de design (temas claro e escuro) |
| Leitura de PDF | pdf.js 6 (`pdfjs-dist`, build legacy) em Web Worker |
| Gráficos | SVG próprio, acessível |
| Back-end | Mínimo: CSP com nonce (`src/proxy.ts`) e `GET /api/health`. **Sem banco de dados** |
| Testes | Vitest + Testing Library · Playwright + axe-core |
| Qualidade | ESLint, Prettier, `npm audit` |
| Deploy | Vercel |

## Arquitetura

```mermaid
flowchart LR
  A[PDF do SIGAA] --> B[Recebimento<br/>tipo, tamanho, assinatura]
  B --> C[Extração<br/>pdf.js em Web Worker]
  C --> D[Validação<br/>é histórico do SIGAA? completo?]
  D --> E[Interpretação<br/>AcademicHistory]
  E --> F[Análise<br/>indicadores, nota, observações]
  F --> G[Painel]
  subgraph Navegador do estudante
    B
    C
    D
    E
    F
    G
  end
```

```
src/
├── app/          rotas (sem regra de negócio)
├── features/     interface por funcionalidade
├── services/     adaptadores: pdf.js e processador local
├── core/         domínio em TypeScript puro (extração, parsing, análise, recomendações)
├── components/   UI, layout e gráficos SVG
└── proxy.ts      CSP com nonce por requisição
```

Detalhes em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Qualidade e validação

- **411 testes** de unidade e componentes (Vitest) e **113 testes ponta a ponta** (Playwright), no computador e no
  celular, com auditoria automática de acessibilidade (axe-core).
- PDFs fictícios gerados por script cobrem layouts do SIGAA e casos de erro (protegido, corrompido, sem texto,
  incompleto, de outro sistema).
- Um **teste de guarda** impede que dados pessoais de um histórico real (mantido só localmente) entrem no repositório.
- **Avaliação com 19 estudantes de 8 cursos**, com questionário anônimo:

| Resultado | |
|---|---|
| Históricos lidos na primeira tentativa | **100%** |
| Leitura em menos de 10 segundos | **95%** |
| Entenderam os resultados | **84%** |
| Acharam útil para decidir | **76%** |
| Recomendariam a um colega | **95%** |

```bash
npm run verify   # typecheck + lint + formatação + testes + auditoria + build + E2E
```

## Como rodar

Requer **Node.js 22.13+**.

```bash
npm install
npm run dev      # http://localhost:3000
```

Produção: `npm run build && npm start`. O app precisa de um servidor Node (o nonce da CSP é gerado por requisição);
não há variáveis de ambiente obrigatórias. Para os testes E2E na primeira vez: `npx playwright install chromium`.

## Limitações conhecidas

- Validado com o layout do SIGAA da UFPB e com layouts fictícios; outras instalações podem exigir ajustes no parser.
- PDFs digitalizados (imagem, sem texto) não são suportados.
- O CRA recalculado pode diferir do oficial, que sempre tem prioridade.
- A nota de desempenho e as observações seguem regras fixas e documentadas; não substituem a orientação do curso.

## Próximos passos

- Reconhecer layouts do SIGAA de outras instituições.
- Incluir pré-requisitos e oferta de turmas no cálculo de integralização.
- Tornar a garantia de privacidade mais visível na interface e melhorar a experiência no celular.

## Documentação

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — stack, camadas, decisões e pontos de extensão
- [`docs/METRICS.md`](docs/METRICS.md) — definição de cada indicador, da nota e das recomendações
- [`docs/TESTING.md`](docs/TESTING.md) — processo de testes
- [`docs/documentacao-do-projeto.pdf`](docs/documentacao-do-projeto.pdf) — documentação ilustrada
- [`PROJECT_STATUS.md`](PROJECT_STATUS.md) — histórico de desenvolvimento, etapa por etapa

## Autor

**Lucas Fernandes Campos Lira** — estudante de Sistemas de Informação na UFPB, Campus IV (Rio Tinto, PB).

- GitHub: [@lucasfernandesdevpb](https://github.com/lucasfernandesdevpb)
- E-mail: lucas.desenvolvedor1209@gmail.com

# Arquitetura — Trilha Acadêmica

## Stack (e por quê)

| Camada | Escolha | Motivo |
|---|---|---|
| Framework | **Next.js 16 (App Router) + React 19** | UI e API no mesmo projeto; rotas de API prontas para login/histórico salvo no futuro; build estático para as páginas atuais. |
| Linguagem | **TypeScript (strict)** | Modelos de domínio tipados (Aluno, Disciplina, Período...) são o coração do projeto. |
| Estilo | **Tailwind CSS 4** + tokens CSS | Design system com tokens claro/escuro em `globals.css`; nenhum valor de cor solto nos componentes. |
| Ícones / fontes | lucide-react; Source Serif 4 + Source Sans 3 **autohospedadas** (`@fontsource-variable`) | Nenhuma requisição a terceiros (privacidade); serifa acadêmica nos títulos. |
| Testes | **Vitest** + Testing Library; **Playwright** + axe-core | Unidade/componente rápidos; E2E em navegador real, desktop e celular, com auditoria de acessibilidade. |
| Leitura de PDF | **pdf.js 6** (`pdfjs-dist`, build *legacy*) em Web Worker | Extrai texto **com coordenadas** no navegador; *legacy* = compatível com celulares antigos; carregado sob demanda. |
| Gráficos (Etapa 5) | SVG próprio (`components/charts`) | Sem dependência; controle total de acessibilidade (tabela equivalente, teclado), CSP e regras de dataviz. |

### Decisão principal: processamento no navegador

O PDF **nunca sai do dispositivo do aluno**. Todo o pipeline roda no cliente.

- **Privacidade máxima** sem esforço de conformidade (nada armazenado, nada trafega).
- **Custo zero de servidor** para o fluxo principal.
- O `core` é TypeScript puro, então o mesmo código pode rodar num backend no futuro
  (ex.: histórico salvo com login) via um `RemoteHistoryProcessor`, sem reescrita.
- A CSP (`connect-src 'self'`) impede tecnicamente o envio para domínios de terceiros.

## Camadas

```
src/
├── proxy.ts                  # Gera o nonce por requisição e aplica a CSP (Next 16 "proxy")
├── security/csp.ts           # Política de segurança de conteúdo (fonte única, testada)
├── app/                      # ROTAS (Next.js). Só composição de páginas; zero regra de negócio.
│   ├── page.tsx              #   Início + upload
│   ├── analise/              #   Dashboard (estado vazio na Etapa 1)
│   ├── privacidade/          #   Como os dados são tratados
│   ├── api/health/           #   API/backend (base para auth e dados salvos)
│   ├── error.tsx, not-found.tsx
│   └── globals.css           #   Design tokens
│
├── core/                     # DOMÍNIO — TypeScript puro, sem React/Next. 100% testável.
│   ├── domain/               #   Modelos: Field<T>, AcademicTerm, Discipline, AcademicHistory,
│   │                         #   Student, Course, Indicators, Recommendation, PerformanceScore...
│   ├── errors/               #   AppError (códigos estáveis) + mensagens pt-BR para o usuário
│   ├── upload/               #   Regras de aceitação (tipo, tamanho, assinatura %PDF-)
│   ├── pipeline/             #   Etapas do processamento + orquestrador genérico
│   ├── logging/              #   Logger que bloqueia dados pessoais por construção
│   ├── extraction/           #   Contrato PdfTextExtractor + reconstrução de linhas por coordenadas
│   ├── recognition/          #   É um histórico? É do SIGAA? Está completo? (sinais ponderados)
│   ├── parsing/              #   Texto → AcademicHistory: tabela guiada pelo cabeçalho, rótulos, legenda,
│   │                         #   totalização, equivalências e validação cruzada
│   ├── analysis/             #   Indicadores com procedência (oficial/calculado/estimado) — ver docs/METRICS.md
│   └── recommendations/      #   Nota de desempenho (5 categorias) + regras de recomendação com evidências
│
├── services/                 # ADAPTADORES
│   ├── processing/           #   HistoryProcessor (contrato) e LocalHistoryProcessor (costura das etapas).
│   │                         #   Futuro: RemoteHistoryProcessor / IA externa — ISOLADOS AQUI.
│   └── pdf/                  #   Implementação do extrator com pdf.js (worker no navegador; Node nos testes)
├── features/                 # FUNCIONALIDADES de UI (componentes + hooks por domínio)
│   ├── upload/               #   Dropzone, lista de etapas, máquina de estados do upload
│   ├── analysis/             #   Página da análise (abas), tabela de disciplinas, dados lidos
│   ├── dashboard/            #   Painel: modelo puro + visão geral, gráficos, destaques
│   ├── recommendations/      #   Aba Recomendações: nota (com a conta), lista filtrável, resumo no Painel
│   └── session/              #   Sessão da análise (somente memória)
├── components/{ui,layout,charts}/ # Componentes visuais reutilizáveis (Button, Card, Tabs, Header, gráficos SVG...)
└── lib/                      # Utilitários genéricos (cn, formatação)
```

**Regra de dependência:** `app → features → services → core`. O `core` não importa nada de fora dele, e o ESLint
(`no-restricted-imports` em `src/core/**`) faz essa regra valer: importar `@/lib`, `@/features`, React ou Next no core é erro.

## Pipeline de processamento

```
Arquivo recebido → Extração do texto → Validação do histórico → Leitura dos dados → Análise → Dashboard
     (upload)         (extraction)          (validation)            (parsing)        (analysis)
```

- Cada etapa é um `StageHandler(ctx) → Partial<ctx>` registrado em `services/processing/local-processor.ts`.
- Etapas: `upload` (tipo/tamanho/assinatura) → `extraction` (pdf.js → `ExtractedDocument`) →
  `validation` (`recognizeHistory`) → `parsing` (`parseHistory` → `AcademicHistory`) →
  `analysis` (`analyzeHistory` → `AnalysisResult`).
- Etapa sem handler aparece como **"Em breve"** (a UI é honesta sobre o que existe).
- Qualquer erro vira `AppError` com código → mensagem clara; etapas seguintes ficam "Não executada".
- Cancelamento via `AbortSignal`.

## Extração e reconhecimento (Etapa 2)

**Por que coordenadas?** Históricos do SIGAA são gerados pelo JasperReports, que grava os textos fora da ordem de
leitura (um rótulo e o seu valor podem estar distantes no fluxo do PDF). `buildLines` agrupa fragmentos pela
coordenada `y`, com tolerância de 45% da altura da fonte, e ordena por `x`. Cada `TextLine` guarda os fragmentos com
`x`/`largura`, para que o parser encontre colunas pelo **cabeçalho da tabela da própria página**.

**Reconhecimento por sinais** (`core/recognition/signals.ts`): cada sinal tem id, descrição e peso. Decisão:

1. Pontuação acadêmica ≥ 6 **e** presença de situações de disciplinas; caso contrário, `HISTORY_UNRECOGNIZED`.
2. Pontuação SIGAA ≥ 3 (menção "sigaa" ou metadado `HistoricoDiscente`); caso contrário, `HISTORY_OTHER_SYSTEM`.
3. Rodapé "Página X de Y": se faltar página, `HISTORY_INCOMPLETE`. Sem numeração, não bloqueia.

Para suportar um layout novo, acrescente padrões em `signals.ts` e uma fixture; a suíte garante que os layouts antigos
continuam funcionando.

**Dados de teste:** `scripts/generate-fixtures.mjs` gera PDFs fictícios. Históricos reais só em
`tests/fixtures/private/` (ignorado pelo Git).

## Leitura dos dados (Etapa 3)

```
ExtractedDocument ──► parseNatureLegend ─┐
                  ──► parseDisciplines ──┼─► AcademicHistory ──► checkConsistency (avisos)
                  ──► parseCourse/Student/OfficialIndices/Workload/Equivalences
```

- **Tabelas:** `detectHeader` reconhece o cabeçalho (≥ 3 colunas conhecidas, incluindo "Situação"). `assignCells`
  coloca cada fragmento na coluna mais próxima **cujo validador aceita o conteúdo**. A 1ª coluna precisa ter
  conteúdo válido (código ou período) para a linha ser considerada disciplina, o que evita confundir rodapés e totais
  com disciplinas.
- **Rótulos:** só fragmentos terminados em ":" são rótulos (assim cabeçalhos de tabela não entram). O valor pode estar
  no mesmo fragmento, no seguinte ou logo abaixo (`searchBelow`).
- **Novas instalações do SIGAA:** acrescente variações em `HEADER_PATTERNS` (colunas), `LABELS` (dados gerais) ou
  `STATUS_RULES` (situações) e uma fixture. Os testes garantem os layouts existentes.

## Privacidade nos testes

- Fixtures versionadas são **fictícias**. Históricos reais ficam em `tests/fixtures/private/` (ignorado pelo Git).
- `tests/unit/private/no-personal-data.test.ts` extrai nome, matrícula, CPF, curso e CRA do histórico privado e
  **falha se qualquer arquivo versionado contiver esses dados**.

## Princípios do modelo de dados

- **`Field<T>`**: todo dado extraído é `found(valor)` ou `missing(motivo)`. A UI mostra "não encontrado"
  em vez de inventar. Ex.: `Discipline.attendancePercent: Field<number>`.
- **CRA**: `CraValue.source` é `official` (impresso no histórico) ou `estimated` com a `formula` explícita.
  Um valor estimado nunca é apresentado como oficial.
- **Situações**: conjunto fechado (`approved`, `failed_grade`, `failed_attendance`, ...) + `rawStatus` original.
- **Recomendações** carregam `evidence[]` — nenhuma afirmação sem dado que a sustente.

## Pontos de extensão planejados

| Funcionalidade futura | Onde entra |
|---|---|
| Login / conta / histórico salvo | `app/api/*`, nova implementação de `features/session` (persistente, com consentimento) |
| Imagens / OCR | novo `AcceptedFormat` em `core/upload/constants.ts` + handler de extração |
| Outros sistemas acadêmicos | `HistoryFormat` + parser próprio em `core/parsing/` |
| Simulação de CRA, metas, planejamento | novos módulos em `core/` consumindo `AcademicHistory` |
| Assistente com IA | `services/ai/` isolado, opt-in, documentado aqui |
| Relatórios exportáveis | `features/reports/` consumindo `AnalysisResult` |

## Identidade visual

- **Referências do lugar, sem marcas oficiais:** Rio Tinto e o Campus IV da UFPB (CCAE). Não há brasão, logotipo nem
  cores institucionais da UFPB: o app é independente e diz isso no rodapé e na página Sobre.
- **Paleta** (`globals.css`):
  - papel e tinta;
  - tijolo, das construções da antiga cidade-fábrica (cor principal);
  - verde do mangue;
  - azul do estuário do Mamanguape.
  As três séries dos gráficos (estuário, tijolo, mangue) foram validadas no claro e no escuro: luminosidade, croma,
  separação para daltonismo (ΔE ≥ 9) e contraste.
- **Tipografia** autohospedada (`@fontsource-variable`): títulos e textos corridos em *Source Serif 4*; interface,
  tabelas e números em *Source Sans 3*.
- **Linguagem visual de documento acadêmico:** seções numeradas (`SectionHeading`), fios em vez de sombras, cantos
  pouco arredondados, rótulos em versalete, notas "Com base no seu histórico" como notas de margem.
- **Desenhos originais em traço** (`components/brand`): a marca (telhado em serra e chaminé) e a paisagem do rodapé
  (mangue, fábrica, torre de igreja, vila operária, rio).
- **Autoria** em `components/layout/nav-links.ts` (`AUTHOR`).
- A página `/sobre` só afirma fatos com fonte, listados em referências no estilo ABNT.

## Impressão / salvar em PDF

- O botão usa `window.print()`; o PDF é gerado pelo navegador, no dispositivo.
- `@media print` em `globals.css`: tokens sempre claros (o tema escuro só vale para `screen`) e todas as abas visíveis.
  Essa regra fica em `@layer base`, porque o preflight do Tailwind esconde `[hidden]` com `!important` nessa camada.
  Cada aba começa numa página nova.
- Somem na impressão (`print:hidden`): menu, rodapé, abas, filtros, botões e o resumo duplicado.
- `useElementWidth` redesenha os gráficos em `PRINT_WIDTH` (660 px, largura útil de um A4) nos eventos `beforeprint`
  e `matchMedia('print')`. O `viewBox` faz o ajuste fino à página.

## Segurança e privacidade

- Sem armazenamento: nem servidor, nem cookies, nem localStorage (testado em E2E).
- **CSP com nonce por requisição + `'strict-dynamic'`** (sem `'unsafe-inline'` em scripts), `connect-src 'self'`,
  `worker-src 'self' blob:`, `frame-ancestors 'none'`; API com `default-src 'none'`. Exige renderização dinâmica.
- Demais cabeçalhos: `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, COOP.
- pdf.js sem WebAssembly e sem fontes embutidas carregadas (só texto).
- **Worker do pdf.js como arquivo estático** (`/pdfjs/pdf.worker.min.mjs?v=<versão>`), copiado de `node_modules` por
  `scripts/copy-pdf-worker.mjs` (`postinstall`, `predev`, `prebuild`; a pasta é ignorada pelo Git).
  - O worker **não** passa pelo Turbopack: o carregador de worker do Turbopack usa `importScripts` (e `eval` em
    desenvolvimento), e o **Safari** bloqueia isso sob a CSP do app. Um módulo único e autocontido funciona igual em
    todos os navegadores.
  - Um teste garante que a cópia é idêntica à do pacote e não tem `importScripts`.
- Erros do leitor que não indicam arquivo danificado (ex.: `UnknownErrorException`, `TypeError`) viram
  `PDF_READER_FAILED`, nunca "PDF corrompido". O tipo e a mensagem técnica (curta, com dígitos longos mascarados)
  vão para o registro, para diagnóstico.
- `npm run audit:prod`: 0 vulnerabilidades em dependências de produção (as de desenvolvimento estão no PROJECT_STATUS).
- `logEvent()` só aceita metadados primitivos e descarta chaves como `name`, `matricula`, `nota`, `file`.
- Mensagens técnicas de erro nunca são mostradas ao usuário.
- Estilos inline: em produção, `style-src` também usa o nonce; em desenvolvimento, `'unsafe-inline'` (exigência do Next em modo dev).

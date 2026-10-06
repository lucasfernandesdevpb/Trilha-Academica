# Arquitetura — Trilha Acadêmica

## Stack (e por quê)

| Camada | Escolha | Motivo |
|---|---|---|
| Framework | **Next.js 16 (App Router) + React 19** | UI e API no mesmo projeto; rotas de API prontas para login/histórico salvo no futuro; build estático para as páginas atuais. |
| Linguagem | **TypeScript (strict)** | Modelos de domínio tipados (Aluno, Disciplina, Período...) são o coração do projeto. |
| Estilo | **Tailwind CSS 4** + tokens CSS | Design system com tokens claro/escuro em `globals.css`; nenhum valor de cor solto nos componentes. |
| Ícones / fontes | lucide-react, Geist **auto-hospedada** | Nenhuma requisição a terceiros (privacidade). |
| Testes | **Vitest** + Testing Library; **Playwright** + axe-core | Unidade/componente rápidos; E2E em navegador real, desktop e celular, com auditoria de acessibilidade. |
| Leitura de PDF (Etapa 2) | **pdf.js** (`pdfjs-dist`) em Web Worker | Extrai texto **com coordenadas** no navegador, permitindo reconstruir linhas/colunas sem depender de posições fixas. |
| Gráficos (Etapa 5) | Recharts (a confirmar na etapa) | Declarativo, responsivo, bom com React. |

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
│   ├── extraction/           #   (Etapa 2) PDF → texto estruturado
│   ├── parsing/              #   (Etapa 3) texto → AcademicHistory (parser SIGAA)
│   ├── analysis/             #   (Etapa 4) indicadores, CRA, evolução
│   └── recommendations/      #   (Etapa 6) recomendações + nota de desempenho
│
├── services/processing/      # ADAPTADORES. HistoryProcessor (contrato) e LocalHistoryProcessor.
│                             #   Futuro: RemoteHistoryProcessor / IA externa — ISOLADOS AQUI.
├── features/                 # FUNCIONALIDADES de UI (componentes + hooks por domínio)
│   ├── upload/               #   Dropzone, lista de etapas, máquina de estados do upload
│   ├── analysis/             #   Dashboard
│   └── session/              #   Sessão da análise (somente memória)
├── components/{ui,layout}/   # Componentes visuais reutilizáveis (Button, Card, Alert, Header...)
└── lib/                      # Utilitários genéricos (cn, formatação)
```

**Regra de dependência:** `app → features → services → core`. O `core` não importa nada de fora dele.

## Pipeline de processamento

```
Arquivo recebido → Extração do texto → Validação do histórico → Leitura dos dados → Análise → Dashboard
     (upload)         (extraction)          (validation)            (parsing)        (analysis)
```

- Cada etapa é um `StageHandler(ctx) → Partial<ctx>` registrado em `services/processing/local-processor.ts`.
- Etapa sem handler aparece como **"Em breve"** (a UI é honesta sobre o que existe).
- Qualquer erro vira `AppError` com código → mensagem clara; etapas seguintes ficam "Não executada".
- Cancelamento via `AbortSignal`.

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

## Segurança e privacidade

- Sem armazenamento: nem servidor, nem cookies, nem localStorage (testado em E2E).
- Cabeçalhos: CSP restritiva, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`.
- `logEvent()` só aceita metadados primitivos e descarta chaves como `name`, `matricula`, `nota`, `file`.
- Mensagens técnicas de erro nunca são mostradas ao usuário.
- **Trade-off conhecido:** CSP usa `'unsafe-inline'` em scripts (scripts de hidratação do Next sem nonce).
  Nonces exigiriam renderização dinâmica; reavaliar quando houver login.

# Trilha Acadêmica

Analise seu desempenho acadêmico a partir do histórico do **SIGAA** em PDF: indicadores, gráficos e
recomendações — com o arquivo processado **no seu navegador**, sem envio a servidores.

> Ferramenta independente, sem vínculo oficial com o SIGAA ou com instituições de ensino.

## Requisitos

- Node.js 22.13+ (exigência do pdf.js 6)

## Como rodar

```bash
npm install
npm run dev          # http://localhost:3000
```

## Qualidade

```bash
npm run verify       # typecheck + lint + testes + build + E2E
```

Para os testes E2E na primeira vez: `npx playwright install chromium`.

Para testar com o seu próprio histórico sem versioná-lo, copie o PDF para
`tests/fixtures/private/historico-real.pdf` (a pasta é ignorada pelo Git).

## Documentação

- [`PROJECT_STATUS.md`](PROJECT_STATUS.md) — andamento, notas de cada etapa, problemas e correções
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — stack, camadas, decisões e pontos de extensão
- [`docs/TESTING.md`](docs/TESTING.md) — processo de testes e critérios objetivos de nota
- [`docs/METRICS.md`](docs/METRICS.md) — definição de cada indicador (CRA, médias, tendência, ritmo...)

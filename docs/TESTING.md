# Processo de testes e critérios de avaliação

## Ciclo obrigatório por etapa

```
PLANEJAR → IMPLEMENTAR → TESTAR → AVALIAR → CORRIGIR → TESTAR NOVAMENTE → média ≥ 9,0 → AVANÇAR
```

A cada etapa roda-se o **conjunto completo** (testes novos + todos os anteriores = regressão).

## Comandos

```bash
npm run typecheck   # TypeScript strict
npm run lint        # ESLint (config Next)
npm test            # Vitest: unidade + componentes (+ pdf.js real em Node)
npm run test:coverage
npm run audit:prod  # vulnerabilidades em dependências de produção
npm run fixtures    # regenera os PDFs fictícios de teste
npm run build       # build de produção
npm run test:e2e    # compila (pretest) e roda o Playwright: desktop + celular (Pixel 7), axe, larguras 320→1920
npm run verify      # typecheck + lint + format:check + test + audit:prod + build + E2E (o build vem do pretest:e2e)
```

## Camadas de teste

| Tipo | Ferramenta | Cobre |
|---|---|---|
| Unidade | Vitest | `core/*` (regras, pipeline, erros, logger, tipos utilitários) |
| Componente | Testing Library | fluxos do upload, foco, mensagens, cancelamento, repetição |
| E2E | Playwright | fluxos reais no navegador, desktop e celular, teclado, arrastar e soltar |
| Acessibilidade | axe-core | WCAG 2.0/2.1/2.2 A+AA em todas as páginas e estados, tema claro e escuro |
| Responsividade | Playwright | sem rolagem horizontal em 320/375/414/768/1024/1280/1920 px; alvos de toque ≥ 24 px |
| Segurança/privacidade | Playwright | cabeçalhos, nenhum POST, nenhum recurso de terceiros, nada em storage/cookies |
| Visual | capturas de tela revisadas manualmente | hierarquia, quebras de linha, estados, tema escuro |
| Extração/reconhecimento | Vitest (Node) + Playwright | pdf.js real com 10 PDFs fictícios; histórico real privado quando presente |

## Fixtures

- `tests/fixtures/pdf/`: PDFs **fictícios** versionados, gerados por `scripts/generate-fixtures.mjs`.
- `tests/fixtures/private/historico-real.pdf`: histórico **real**, **nunca versionado** (`.gitignore`). Os testes
  `tests/unit/private/*` e o E2E "histórico REAL" rodam só se o arquivo existir. As asserções não contêm dados pessoais.

## Critério objetivo de nota (0–10) por funcionalidade

1. Cada funcionalidade tem uma lista de verificação (testes automatizados + inspeção).
2. **Nota base** = 10 × (itens atendidos / itens totais).
3. **Descontos por defeito conhecido em aberto**: crítico −3,0 · médio −1,0 · menor −0,25 a −0,5.
4. Teto de **9,8** quando a funcionalidade depende de algo ainda não validado com dados reais.
5. Média simples das funcionalidades. **Avança somente com média ≥ 9,0** e **nenhum defeito crítico aberto**.

Defeitos encontrados em auditoria viram **teste de regressão** antes de serem dados como corrigidos.

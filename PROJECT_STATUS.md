# PROJECT_STATUS — Trilha Acadêmica

> Analisador de desempenho acadêmico a partir do histórico do SIGAA.
> Arquitetura: `docs/ARCHITECTURE.md` · Processo de testes: `docs/TESTING.md`

## Resumo

| Etapa | Status | Média |
|---|---|---:|
| 1 — Estrutura, layout, navegação, página inicial, upload | ✅ **CONCLUÍDA** (3 rodadas) | **10,0** |
| 2 — Leitura do PDF (extração, validação, formato) | ✅ **CONCLUÍDA** (2 rodadas) | **9,95** |
| 3 — Parser acadêmico | ⏭️ **PRÓXIMA** | — |
| 4 — Análise (CRA, estatísticas, evolução) | ⏳ Pendente | — |
| 5 — Dashboard (cards, gráficos, tabelas) | ⏳ Pendente | — |
| 6 — Recomendações e nota de desempenho | ⏳ Pendente | — |
| 7 — Refinamento | ⏳ Pendente | — |

**Suíte atual:** 137 testes unitários/componentes · 85 E2E (desktop + celular) · cobertura 95,6% das linhas
(`core`, `services`, `features`) · 0 violações de acessibilidade · 0 vulnerabilidades em dependências de produção.

> **Sobre "10,0":** segue o critério de `docs/TESTING.md`: todos os itens da lista de verificação
> atendidos e **nenhum defeito conhecido em aberto**. Não quer dizer que o código seja "perfeito";
> riscos residuais aceitos ficam listados explicitamente abaixo.

---

## ETAPA 1 — Estrutura

**Status:** CONCLUÍDA · **Média final:** 10,0/10

### Rodada 3 (pedido: levar a 10) — limitações que ficaram abertas na rodada 2 e foram resolvidas

| # | Limitação (rodada 2) | Correção | Teste de regressão |
|---|---|---|---|
| 1 | CSP com `'unsafe-inline'` em scripts | **Nonce por requisição + `'strict-dynamic'`** em `src/proxy.ts`; política centralizada em `src/security/csp.ts`; API com `default-src 'none'` | Unidade (diretivas) + E2E (nonce muda a cada requisição, scripts carregam o nonce, zero violações de CSP em todas as páginas) |
| 2 | Menu móvel não fechava ao tocar fora | Fecha ao tocar/clicar fora; Esc devolve o foco ao botão | E2E móvel (toque fora, foco) |
| 3 | Instrução de download do histórico era uma linha solta | Ajuda recolhível "Como baixar meu histórico no SIGAA?" (`<details>` nativo, acessível) | E2E |
| 4 | Progresso tinha só 1 etapa real | Extração e validação reais (Etapa 2), validadas com histórico real | E2E com histórico real |
| 5 | `npm audit`: 5 alertas "high" | Investigado: todos vêm de `braces` (via `eslint-config-next`), **somente em ferramenta de lint**; não há versão corrigida publicada. Criado `npm run audit:prod` → **0 vulnerabilidades** no que vai para produção | `audit:prod` dentro de `npm run verify` |

### Notas por funcionalidade

| Funcionalidade | R1 | R2 | R3 (final) |
|---|---:|---:|---:|
| Estrutura e arquitetura | 9,5 | 9,5 | 10 |
| Navegação e layout | 9,1 | 9,4 | 10 |
| Página inicial | 8,1 | 9,6 | 10 |
| Upload (clique / teclado / arrastar) | 8,7 | 9,6 | 10 |
| Validação do arquivo | 9,6 | 9,6 | 10 |
| Progresso do processamento | 9,2 | 9,2 | 10 |
| Tratamento de erros | 9,2 | 9,5 | 10 |
| Responsividade | 8,5 | 9,6 | 10 |
| Acessibilidade | 9,4 | 9,5 | 10 |
| Segurança e privacidade | 9,3 | 9,3 | 10 |
| Testes automatizados | 8,4 | 9,5 | 10 |
| **Média** | **9,00** | **9,48** | **10,0** |

### Histórico das rodadas 1–2 (problemas → correções)

Hero e rodapé quebrando no celular · título "saltando" · duplo clique processando 2× · contorno de foco duplo ·
E2E testando build antigo · seletores ambíguos · conflito `playwright-core` · fontes do Google no build.
Todos corrigidos e cobertos por testes (detalhes no histórico do Git).

### Riscos residuais aceitos (não são defeitos)

- **Dependência de desenvolvimento** `braces@3.0.3` (alerta GHSA-vfj7-8cjw-p6xm), sem correção publicada; só é usada
  pelo ESLint em padrões de arquivo do próprio projeto. Reavaliar quando o `eslint-config-next` atualizar.
- **Renderização dinâmica** de todas as páginas (exigência do nonce de CSP): pequeno custo de servidor por requisição.

---

## ETAPA 2 — Leitura do PDF

**Status:** CONCLUÍDA · **Média final:** 9,95/10 (rodada 1: 9,62)

### Implementado

- **Extração** (`core/extraction` + `services/pdf`): pdf.js (Mozilla), build *legacy* (celulares antigos), em
  **Web Worker** (a interface não trava), **carregado sob demanda** (a página inicial não baixa o leitor) e
  **pré-carregado ao selecionar o arquivo** (pdf.js + worker), com o worker reaproveitado entre análises.
- **Reconstrução de linhas por coordenadas** (`buildLines`): o SIGAA/JasperReports emite os textos fora da ordem
  de leitura; agrupamos por `y` com tolerância relativa à altura da fonte e ordenamos por `x`. As coordenadas de
  cada fragmento são preservadas para o parser (Etapa 3). Nenhuma posição fixa.
- **Erros de PDF** com mensagens claras: corrompido, truncado, protegido por senha, sem texto (digitalizado),
  páginas demais (> 40), tempo esgotado (30 s, com "Tentar novamente") e cancelamento.
- **Reconhecimento** (`core/recognition`) por sinais de conteúdo com pesos documentados:
  - é um histórico acadêmico? (título, componentes, tabela CH/nota/situação, ≥ 3 situações, ≥ 3 períodos `AAAA.P`,
    matrícula, índice). Exige evidência de disciplinas cursadas.
  - é do SIGAA? (menção "sigaa" **ou** metadado do relatório `HistoricoDiscente`; código de verificação).
  - situações por extenso **e** siglas (APR, REPF, TRANC, MATR...), sem depender de acentos ou caixa.
  - Resultado: `sigaa`, com confiança de 0 a 100%, ou erro específico: **não reconhecido**, **outro sistema**
    ou **incompleto**.
- **Completude**: lê "Página X de Y" em cada página e detecta páginas faltando; quando não há numeração, não bloqueia
  e informa "sem numeração no rodapé".
- **Interface**: resumo "Histórico do SIGAA reconhecido" com instituição, páginas, data de emissão e confiança.
  **Não exibe nome, matrícula nem CPF.** Dados ausentes aparecem como "não encontrado".
- **Fixtures**: `scripts/generate-fixtures.mjs` gera 10 PDFs **fictícios** (histórico sintético de 3 páginas que imita
  a estrutura real, layout alternativo com siglas, incompleto, outro sistema, documento comum, sem texto,
  protegido, corrompido, truncado, 41 páginas).
- **Histórico real** do usuário usado como referência **fora do Git** (`tests/fixtures/private/`, no `.gitignore`);
  os testes com ele rodam só onde o arquivo existe e não contêm dados pessoais nas asserções.

### Validação com o histórico real (UFPB)

- 3 páginas, mais de 6 mil caracteres, ordem de leitura reconstruída corretamente (tabelas de disciplinas linha a linha).
- Reconhecido como SIGAA com confiança ≥ 90%; completude 3 de 3; instituição e data de emissão encontradas.
- Removendo uma página → "Histórico incompleto".
- No navegador (desktop e celular): reconhecido sem nenhuma requisição de envio, sem logar conteúdo; estável em 3 repetições.
- Observação útil para a Etapa 4: o próprio histórico traz a regra oficial do CRA da instituição
  ("CRA = SUM(Média × CH) / CH Total", considerando Aprovado, Dispensado, Reprovado e Falta).

### Notas por funcionalidade

| Funcionalidade | R1 | R2 (final) |
|---|---:|---:|
| Regressão da Etapa 1 | 9,5 | 10 |
| Extração do texto | 9,0 | 10 |
| Reconstrução de linhas / ordem de leitura | 10 | 10 |
| Erros de PDF (corrompido, senha, sem texto, páginas, timeout) | 10 | 10 |
| Identificação do formato SIGAA | 8,6 | 9,6 |
| Verificação de completude | 10 | 10 |
| Interface do resultado | 9,5 | 10 |
| Tratamento de erros | 10 | 10 |
| Privacidade e segurança | 10 | 10 |
| Desempenho | 9,5 | 9,8 |
| Acessibilidade | 10 | 10 |
| Responsividade | 10 | 10 |
| Testes automatizados | 9,0 | 10 |
| **Média** | **9,62** | **9,95** |

**Por que não é 10:**
- *Identificação do formato (9,6):* calibrada com **um** histórico real (UFPB) e dois layouts sintéticos. O teto do
  critério (9,8) se aplica porque outras instituições ainda não foram validadas com dados reais; −0,2 porque o
  rótulo "Emitido em" pode variar entre instalações (nesse caso aparece "não encontrado", sem bloquear).
- *Desempenho (9,8):* cerca de 0,5 s de processamento real; o worker de ~1,3 MB é baixado durante a seleção do
  arquivo, o que ainda pode levar alguns segundos em 3G.

### Problemas encontrados → corrigidos (rodada 1)

| # | Problema | Severidade | Correção | Regressão |
|---|---|---|---|---|
| 1 | Confiança subestimada ("Média 67%") em histórico legítimo: menção ao SIGAA e metadado contavam como evidências somadas, mas são alternativas | Médio | Teto `SIGAA_CONFIDENCE_CAP` + `computeConfidence` documentado | Unidade (100% com sinais redundantes; layout alternativo ≥ 75%) |
| 2 | Revisão de código: controle de timeout/cancelamento confuso, com possível rejeição de promise não tratada | Médio | Reescrito com uma única promise de interrupção, `catch` na leitura perdedora e limpeza no `finally` | Unidade (timeout, cancelamento antes/durante) |
| 3 | Worker do pdf.js só baixava depois do clique em "Analisar" | Menor | Worker criado no pré-carregamento e compartilhado | E2E (worker existe antes do clique) |
| 4 | Rótulo longo espremia o resumo no desktop | Menor | "Confiança" | Revisão visual |
| 5 | Teste de posição do título media a janela (o foco no resultado rola a página) | Teste | Mede a posição no documento | — |
| 6 | Teste de cancelamento atingia o limite de páginas antes do cancelamento | Teste | Limite ajustado no teste | — |
| 7 | Teste do worker procurava o nome do arquivo (o Turbopack embrulha o worker) | Teste | Verifica a existência do worker e a origem | — |
| 8 | Import dinâmico frágil nos E2E (dependia da ordem de execução) | Teste | Imports estáticos | — |
| 9 | Teste do truncado aceitava vários resultados | Teste | Agora estrito: `PDF_CORRUPTED` | — |
| 10 | Teste de console no celular ficava esperando um link escondido (30 s) | Teste | Usa o logo, visível em qualquer largura | — |

### Decisões técnicas

1. **pdf.js legacy em Web Worker, sob demanda.** Compatibilidade com celulares antigos sem pesar a página inicial.
2. **`useWasm: false`, `disableFontFace: true`.** Só precisamos do texto: nada de WebAssembly nem downloads extras.
   (O pdf.js 6 não usa mais `eval`.)
3. **Reconhecimento por sinais ponderados,** não por posição nem por instituição: novos layouts entram como padrões novos.
4. **Página sem numeração não bloqueia.** Bloquear só quando há evidência de página faltando evita falsos negativos.

---

## ETAPA 3 — Parser acadêmico

**Status:** PRÓXIMA

**Plano:**
- `core/parsing/sigaa/`: dados gerais (curso, campus, turno, currículo, ingresso, status, CRA oficial) por pares
  rótulo→valor nas linhas, com fallback "logo abaixo" (caso do CRA).
- Tabela de disciplinas usando as **colunas do cabeçalho** (posições x de "CH", "Nota", "Situação"...) da própria página,
  e não posições fixas; suporte a "---", siglas e situações por extenso.
- Normalização das situações (`APROVADO`, `REP. FALTA`, `EQUIVALÊNCIA`, `APROVEITADO`, `PENDENTE`, `MATRICULADO`...),
  natureza (OB/OP/CO/CF/EQ, conforme a legenda do próprio documento), totalização (exigido, integralizado, pendente)
  e equivalências.
- Validação cruzada: soma de CH × totalização; disciplinas sem nota; avisos sem dados pessoais.

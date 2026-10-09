# PROJECT_STATUS — Trilha Acadêmica

> Analisador de desempenho acadêmico a partir do histórico do SIGAA.
>
> **Documentação do projeto (para quem usa, com imagens):**
> [Trilha Acadêmica — documentação do projeto](https://claude.ai/code/artifact/70b34322-5671-4e27-8684-c1dbb4fa7cd5).
> Toda nova funcionalidade ganha uma seção lá e uma linha no Registro de mudanças, com capturas feitas a partir do
> histórico fictício.
> Arquitetura: `docs/ARCHITECTURE.md` · Processo de testes: `docs/TESTING.md`

## Resumo

| Etapa | Status | Média |
|---|---|---:|
| 1 — Estrutura, layout, navegação, página inicial, upload | ✅ **CONCLUÍDA** (3 rodadas) | **10,0** |
| 2 — Leitura do PDF (extração, validação, formato) | ✅ **CONCLUÍDA** (2 rodadas) | **9,95** |
| 3 — Parser acadêmico | ✅ **CONCLUÍDA** (2 rodadas) | **9,94** |
| 4 — Análise (CRA, estatísticas, evolução) | ✅ **CONCLUÍDA** (2 rodadas) | **9,96** |
| 5 — Dashboard (cards, gráficos, tabelas) | ✅ **CONCLUÍDA** (2 rodadas) | **9,97** |
| 6 — Recomendações e nota de desempenho | ✅ **CONCLUÍDA** (2 rodadas) | **9,98** |
| 7 — Refinamento e auditoria final | ✅ **CONCLUÍDA** (2 rodadas) | **9,96** |

**Suíte atual:** 407 testes unitários/componentes · 113 E2E (desktop + celular) · cobertura 97,9% das linhas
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
  Também impede o cache de voltar/avançar do navegador (`no-store`), o que é aceitável e até desejável numa página
  com dados pessoais.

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

**Status:** CONCLUÍDA · **Média final:** 9,94/10 (rodada 1: 9,52)

### Implementado

- **`core/parsing/`**: transforma o texto extraído em `AcademicHistory` (TypeScript puro, ~4 ms por histórico).
- **Tabela de disciplinas guiada pelo cabeçalho** (`table-columns.ts`): as colunas vêm do cabeçalho de cada tabela
  ("Componente Curricular", "CH", "Tipo", "Ano/Sem", "Turma", "Nota", "Situação" e variações como "Ano/Período",
  "Freq %", "Média"). Cada célula vai para a coluna mais próxima **cujo validador aceita o conteúdo**. Isso resolve
  "PENDENTE" centralizado sob a coluna Nota, os "---" e as colunas em outra ordem.
- Código e nome separados (inclusive "EXA0001 - NOME"); **nome quebrado em duas linhas** é unido somente se a
  linha seguinte estiver alinhada ao início do nome e logo abaixo dele; tabela que continua na página seguinte.
- **Situações** normalizadas (por extenso e siglas) com o texto original preservado; desconhecidas → "outra
  situação" + aviso (nunca adivinha).
- **Natureza** (obrigatória, optativa, flexível, equivalente, extracurricular) **somente pela legenda do próprio
  documento**; sem legenda, fica "não informada" e a sigla original é preservada.
- **Dados gerais** por rótulo → valor (mesmo fragmento, fragmento seguinte ou logo abaixo, como o CRA): nome,
  matrícula, curso/campus/turno/modalidade, currículo, ingresso (período e forma), situação, período atual
  (mín./máx.), prazo de conclusão, trancamentos, **CRA oficial** (IRA/MC ficam separados e nunca viram CRA),
  totalização (exigido/integralizado/pendente) e equivalências.
- **Não extraímos** CPF, filiação, data/local de nascimento nem nacionalidade (minimização de dados).
- **Validação cruzada** com avisos neutros: totais que não fecham, soma da CH cumprida × integralizado (só quando há
  legenda), notas fora de 0–10, linhas ilegíveis, duplicatas.
- **Pipeline**: etapa "Leitura dos dados acadêmicos" ativa; erro novo `HISTORY_PARSE_FAILED`.
- **Tela "Dados lidos do seu histórico"** (`/analise`): aluno e curso, CRA oficial (com as casas decimais do
  documento), carga horária, disciplinas por seção com filtro por situação e busca sem acento, equivalências e avisos.
  No desktop, tabela; no celular, lista. Dados ausentes aparecem como "não encontrado" ou "—".

### Validação com o histórico real (UFPB)

- **54 de 54** disciplinas lidas (conferido com uma contagem independente por regex), 0 linhas ignoradas, 10 tabelas.
- Todos os 13 campos de aluno e curso encontrados; CRA oficial encontrado; totalização fecha.
- **Validação cruzada sem nenhum aviso**: a soma da CH das disciplinas cumpridas (aprovadas + dispensadas,
  excluindo equivalentes/extracurriculares) é igual à carga integralizada informada. Isso confirma a regra com dado real.
- Equivalências: os 3 pares citam códigos **e nomes** idênticos aos lidos na tabela.

### Notas por funcionalidade

| Funcionalidade | R1 | R2 (final) |
|---|---:|---:|
| Regressão das Etapas 1–2 | 10 | 10 |
| Dados gerais (aluno e curso) | 10 | 9,6 |
| CRA oficial | 10 | 10 |
| Leitura da tabela (colunas pelo cabeçalho) | 10 | 9,8 |
| Situações e naturezas | 10 | 9,8 |
| Nomes das disciplinas | **7,0** | 10 |
| Totalização, equivalências e validação cruzada | 10 | 10 |
| Tratamento de erros | 10 | 10 |
| Interface de conferência | 8,3 | 10 |
| Responsividade | 9,0 | 10 |
| Acessibilidade | 10 | 10 |
| Privacidade | 10 | 10 |
| Desempenho | 10 | 10 |
| Testes automatizados | 9,0 | 10 |
| **Média** | **9,52** | **9,94** |

**Por que não é 10:** dados gerais, tabela e situações foram validados com **um** histórico real (UFPB) e dois layouts
sintéticos. Aplica-se o teto de 9,8 do critério para o que depende de outras instalações do SIGAA. Os rótulos de dados
gerais (−0,4) são a parte mais sujeita a variação; quando um rótulo é diferente, o campo aparece como
"não encontrado", nunca com valor errado.

### Problemas encontrados → corrigidos (rodada 1)

| # | Problema | Severidade | Correção | Regressão |
|---|---|---|---|---|
| 1 | **Títulos de seção colados ao nome da última disciplina** ("MATEMÁTICA DISCRETA PERÍODO 2", "... TOTALIZAÇÃO"). Encontrado na **revisão visual com o histórico real**; os testes não pegaram porque nenhum conferia o nome da última linha antes de uma seção | **Crítico** | Continuação de nome exige alinhamento horizontal com o início do nome e proximidade vertical (relativos à altura da fonte) | 5 testes (unidade, lista completa de nomes da fixture, invariante no histórico real); confirmado que falham com a regra antiga |
| 2 | Tabela no celular quebrava palavras no meio e cortava o selo de situação | Médio | Lista própria para celular; tabela a partir de 640 px | E2E em 320–1280 px + revisão visual |
| 3 | CRA ausente: "não encontrado" gigante abaixo de "valor informado pelo histórico" (contraditório) | Menor | Mensagem explícita: nenhum valor apresentado como oficial | Unidade + E2E |
| 4 | "Emitido em não encontrado"; "não encontrado" quebrando em caixas pequenas | Menor | Omite o trecho; `FieldValue compact` ("—" + texto para leitor de tela) | Unidade + E2E |
| 5 | Fixture sintética com totalização incoerente (720 h) | Teste | Corrigida (480 h = soma real) | Validação cruzada sem avisos |
| 6 | Privacidade: texto dizia que CPF "não é lido", mas o pdf.js extrai todo o texto para a memória | Menor (precisão) | Texto corrigido: não é interpretado, guardado nem exibido | — |
| 7 | `tsconfig` mirava ES2017 | Menor | ES2022 | typecheck |

### Decisões técnicas

1. **Cabeçalho + validação de conteúdo.** Só a geometria falha em casos reais ("PENDENTE"); só o conteúdo falha em
   colunas numéricas parecidas (CH × nota). Combinar os dois é robusto sem posições fixas.
2. **A legenda do documento decide a natureza.** "OB" significa coisas diferentes em instituições diferentes.
3. **O texto completo do PDF não sai da etapa de leitura.** A sessão guarda apenas o `AcademicHistory`.
4. **Avisos em vez de correções silenciosas.** Nota 85 não vira 8,5; o aviso fica visível para o aluno.

---

## ETAPA 4 — Análise

**Status:** CONCLUÍDA · **Média final:** 9,96/10 (rodada 1: 9,72) · Definições: `docs/METRICS.md`

### Implementado

- **`core/analysis/`** (funções puras): CRA, contagens, médias, taxas, carga horária, progresso, desempenho por
  período, CRA acumulado estimado, tendência, quedas significativas, maiores/menores notas, disciplinas com
  reprovação e ritmo de integralização. A etapa "Análise do desempenho" está ativa: **o pipeline completa as 5 etapas**.
- **Procedência em cada número**: Oficial / Calculado / Estimativa, com a base de cálculo em linguagem simples.
- **CRA**: oficial sempre que existir (preservando as casas impressas). Sem ele, há uma estimativa pela **regra lida do
  próprio histórico** (novo: `parseCraRule`) ou pela regra genérica, sempre rotulada e com a fórmula visível.
- **Consistência do CRA**: o recálculo é comparado ao oficial, e a diferença é mostrada ao aluno.
- **Seção "Indicadores"** na página de análise: KPIs, situação das disciplinas, carga horária, evolução por período
  (tabela + tendência + quedas), destaques, reprovações e ritmo. **Factual**: avaliação e recomendações ficam para a Etapa 6.

### Descoberta importante (documentada em METRICS.md)

Aplicando literalmente a fórmula do CRA **impressa no próprio histórico real**, o recálculo fica cerca de 0,1 ponto
acima do oficial. Testei sistematicamente 352 combinações de critérios: as 3 que "batem" se contradizem e contrariam
a regra impressa (coincidência numérica). **Conclusão: o cálculo oficial usa critérios ausentes do documento.**
Consequências no produto: o oficial tem prioridade absoluta; estimativas são rotuladas; o "CRA acumulado por período"
avisa que é aproximado. Isso cumpre o requisito de "não apresentar estimativa como oficial" com evidência.

### Validação

- **Valores calculados à mão** no histórico sintético (ex.: média ponderada 4152/600 = 6,92; tendência
  (8,37 − 6,23)/2 = 1,07; ritmo ⌈2520/160⌉ = 16 períodos) e em casos unitários.
- **Invariantes** verificadas no sintético e no real: tentativas = aprovações + reprovações; taxas somam 100%; soma
  por período = total; médias em 0–10; progresso em 0–1; maiores ≥ menores, sem sobreposição.
- **Teste de mutação**: 5 erros plantados (ignorar o oficial, classificar mal a reprovação por nota e falta, período
  em andamento, acumulado sem o próprio período, listas sobrepostas), todos detectados.
- Histórico real: oficial usado, regra do documento lida, recálculo próximo mas diferente (como documentado),
  progresso, tendência e ritmo disponíveis.

### Notas por funcionalidade

| Funcionalidade | R1 | R2 (final) |
|---|---:|---:|
| Regressão das Etapas 1–3 | 10 | 10 |
| CRA (oficial, estimativa, regra do documento) | 9,5 | 9,8 |
| Consistência oficial × recálculo | 10 | 10 |
| Contagens e taxas | 10 | 10 |
| Médias | 10 | 10 |
| Carga horária e progresso | 10 | 10 |
| Desempenho por período e CRA acumulado | 10 | 10 |
| Tendência | 9,0 | 10 |
| Quedas, destaques e reprovações | 10 | 10 |
| Ritmo de integralização | 10 | 9,6 |
| Interface dos indicadores | 8,25 | 10 |
| Acessibilidade e responsividade | 10 | 10 |
| **Privacidade** | **9,0** | 10 |
| Testes automatizados | 10 | 10 |
| Documentação das métricas | 10 | 10 |
| **Média** | **9,72** | **9,96** |

**Por que não é 10:** *CRA (9,8)*: a estimativa sem CRA oficial pode diferir (evidência: cerca de 0,1 ponto no
histórico real). Isso fica rotulado, mas é uma limitação real. *Ritmo (9,6)*: a projeção supõe ritmo constante e
ignora pré-requisitos, oferta de turmas e estágio/TCC. É rotulada como estimativa, mas é deliberadamente simples.

### Problemas encontrados → corrigidos (rodada 1)

| # | Problema | Severidade | Correção | Regressão |
|---|---|---|---|---|
| 1 | **Dados pessoais reais em testes versionados** (CRA, totais de CH, curso/campus e pares disciplina+nota), vindos da Etapa 3 e repetidos nesta etapa. Encontrado em auditoria própria | **Médio (privacidade)** | Substituídos por valores fictícios com as contas refeitas | **Guarda automática**: teste que extrai nome, matrícula, CPF, curso e CRA do histórico privado e falha se qualquer arquivo versionado os contiver. Validado plantando um vazamento |
| 2 | Tendência "em alta: +0,15" com faixa estável de ±0,15: a classificação usava 3 casas e a exibição 2 | Médio | Classifica pelo valor exibido; acrescenta comparação início × recente | Teste com inclinação 0,1517 |
| 3 | CRA oficial arredondado a 2 casas na exibição | Menor | `decimals` do valor impresso | Teste com "7.4521" |
| 4 | Motivo errado para o CRA indisponível ("sem notas" quando faltava CH) | Menor | Motivo específico para cada caso | Unidade + componente |
| 5 | Plurais "aprovação(ões)" e erros de concordância ("médias estável", "2,1 ponto") | Menor | `plural()` e `points()`; rótulos concordam com "médias" | Unidade |
| 6 | Taxa "91,3%" no número e "(91%)" no texto | Menor | Texto sem a porcentagem duplicada | — |
| 7 | Painel de upload ficava "em processamento" (com Cancelar) após a análise completa | Menor | Novo estado "done" ("Análise concluída" + "Ver análise") | Componente |

### Decisões técnicas

1. **Procedência como tipo** (`Measure.provenance`): impossível exibir um número sem dizer de onde ele vem.
2. **A regra do documento prevalece sobre a genérica**; uma regra com termos desconhecidos é descartada inteira.
3. **Indicadores calculados na hora** se a sessão tiver só o histórico (função pura, ~ms).
4. **Parâmetros de julgamento** (0,15; 1,5; 3) centralizados em `constants.ts` e documentados.

---

## ETAPA 5 — Dashboard

**Status:** CONCLUÍDA · **Média final:** 9,97/10 (rodada 1: 9,41)

### Implementado

- **Página da análise em abas** (`components/ui/tabs.tsx`, padrão WAI-ARIA; ← → Home End): **Painel**,
  **Disciplinas (n)** e **Dados lidos**. Painéis inativos ficam montados e ocultos, então filtros e busca sobrevivem
  à troca de aba.
- **Visão geral** (`features/dashboard/overview.tsx`):
  - CRA como número em destaque (oficial com as casas impressas, ou estimativa rotulada com a fórmula), com médias
    ponderada e simples logo abaixo.
  - Progresso no curso com medidor (`role="meter"`) e carga horária integralizada, pendente e exigida.
  - Quatro números-chave: aprovação, componentes concluídos (códigos distintos), reprovações e pendências.
    Ficaram como números e não como gráficos, porque um gráfico de uma barra só não acrescenta nada.
- **Três gráficos em SVG próprio** (`components/charts/*`), sem nova dependência; Recharts foi descartado (≈ 100 kB
  e um controle mais fraco de acessibilidade e de CSP):
  - Evolução: linha da média do período e CRA acumulado estimado **tracejado** (o tracejado é reservado à estimativa),
    num único eixo de 0 a 10, com a maior queda indicada na nota do gráfico.
  - Desempenho por período: colunas empilhadas de aprovações, reprovações e trancamentos.
  - Distribuição das notas: 10 faixas, série única, valores no topo e sem legenda.
- **Regras da skill de dataviz aplicadas:**
  - Paleta validada (claro e escuro), atribuída sempre na mesma ordem.
  - Barras ≤ 24 px, ponta arredondada de 4 px e 2 px de intervalo; linhas de 2 px; marcadores com anel.
  - Grade fina; legenda a partir de 2 séries; rótulos diretos só nas pontas e omitidos se colidirem.
  - Tooltip com o valor primeiro; nenhum gráfico de dois eixos.
- **Acessibilidade dos gráficos:**
  - Todo gráfico tem uma **tabela equivalente** ("Ver tabela"/"Ver gráfico", `aria-pressed`). A tabela de desempenho
    também traz a CH aprovada por período, que vinha da tabela da Etapa 4.
  - Cada gráfico é uma única parada de Tab; as setas, Home, End e Esc percorrem os pontos, com anúncio `aria-live`.
  - Os valores do tooltip também estão na tabela.
- **Estados vazios** explicativos (nunca eixos vazios); cada indisponibilidade mostra o motivo.

### Validação

- 355 testes unitários, 103 E2E e axe sem violações em claro e escuro, nas 3 abas e com as tabelas abertas.
- Sem rolagem horizontal de 320 a 1280 px em cada aba.
- Nenhum erro de console nem violação de CSP durante a interação com os gráficos.
- Revisão visual por captura de tela: desktop claro e escuro, 390 px e 320 px. Com o histórico real a revisão foi
  feita só no espaço de trabalho, e nenhuma captura foi versionada.
- Os novos valores esperados nos testes foram conferidos à mão contra a tabela do PDF sintético (ex.: 8 componentes
  concluídos = 7 códigos aprovados distintos + 1 dispensada).

### Notas por funcionalidade

| Funcionalidade | Rodada 1 | Rodada 2 | Observação |
|---|---:|---:|---|
| Visão geral (CRA, progresso, KPIs) | 9,0 | 10,0 | Médias ponderada/simples tinham sumido com a seção antiga; card de progresso deixava vão |
| Gráfico de evolução | 9,3 | 9,9 | Tooltip cortava "CRA acumulado (estimativa)". Residual: o tooltip pode cobrir parte da linha (só realça; a tabela tem tudo) |
| Desempenho por período | 9,3 | 10,0 | CH aprovada por período (da Etapa 4) restaurada na tabela equivalente |
| Distribuição das notas | 10,0 | 10,0 | — |
| Destaques e ritmo | 10,0 | 10,0 | — |
| Tabela equivalente / teclado / leitores de tela | 10,0 | 10,0 | — |
| Abas e layout | 8,8 | 9,8 | Cartões cresciam até a largura da tabela (rolagem a 320 px). Residual: a 320 px a barra de abas rola dentro de si mesma |
| Responsividade e modo escuro | 8,5 | 10,0 | Título espremido pelo botão "Ver tabela" e etiqueta "Calculado" colidindo a 320 px |
| Segurança (CSP) e privacidade | 9,0 | 10,0 | Marcador de altura usava `style=` no HTML do servidor, o que a CSP de produção bloqueia (salto de layout) |
| Testes e regressão | 9,0 | 10,0 | `test:e2e` sozinho testava um build antigo |
| **Média** | **9,41** | **9,97** | |

### Problemas encontrados → corrigidos (rodada 1)

1. **Build antigo nos E2E:** rodar `npm run test:e2e` sozinho servia o build anterior. Criado o `pretest:e2e`
   (`next build`), e o `verify` deixou de compilar duas vezes.
2. **CSP:** o espaço reservado de altura dos gráficos usava o atributo `style`, que a CSP com nonce de produção
   bloqueia. Trocado por um `<svg height>`. Já o tooltip é posicionado pelo CSSOM no cliente, o que a CSP permite
   (verificado no E2E).
3. **Rolagem a 320 px com tabelas abertas:** os itens do grid tinham `min-width: auto`. Corrigido com `min-w-0` no
   cartão do gráfico.
4. **Tooltip truncava** o nome da série: largura de 232 px e quebra de linha.
5. **Celular:** o botão "Ver tabela" passou a mostrar só o ícone (nome acessível completo e alvo de 44 px); o
   cabeçalho dos números-chave quebra a linha em vez de colidir.
6. **Informação perdida na migração:** as médias ponderada e simples e a CH aprovada por período voltaram (cartão do
   CRA e tabela equivalente).
7. O cartão de progresso passou a ocupar toda a altura da linha.

### Decisões técnicas

- **SVG em pixels reais** (com `ResizeObserver`) em vez de `viewBox` escalado: o texto mantém sempre 11 px.
  Escalas em funções puras (`scale.ts`), com testes próprios.
- **Modelo do painel** (`features/dashboard/model.ts`) puro, sem React: os componentes só desenham.
- Períodos sem nota ficam fora do gráfico de evolução, e nenhum valor é interpolado (um valor ausente interrompe a
  linha).
- Os dados de aluno e curso foram para a aba "Dados lidos", e o Painel abre direto nos números.

---

## ETAPA 6 — Recomendações e nota de desempenho

**Status:** CONCLUÍDA · **Média final:** 9,98/10 (rodada 1: 9,12)

### Implementado

- **Nota de desempenho** (`core/recommendations/score.ts`): cinco categorias com fórmula explícita (desempenho nas
  notas, aprovação, ritmo, evolução, regularidade) e pesos 35/20/20/15/10. As definições estão em `docs/METRICS.md`.
  - Uma categoria sem dados fica indisponível, com o motivo, e os pesos das demais são renormalizados (a cobertura
    aparece na tela).
  - A nota é rotulada como **indicador do aplicativo, não oficial**. Categorias que usam estimativa ganham o selo
    correspondente.
- **Recomendações** (`core/recommendations/rules.ts`): 13 regras determinísticas, cada uma com tipo (atenção,
  organização, evolução, ponto forte), prioridade e **evidências** tiradas do histórico.
  - Sem evidência, nada é recomendado.
  - Reprovações resolvidas por aprovação, dispensa ou **equivalência** não são cobradas.
  - As horas por período necessárias para cumprir os prazos são calculadas e rotuladas como estimativa.
- **Aba "Recomendações"**:
  - Nota em destaque, com faixa e "A conta" (peso × nota de cada categoria → soma → nota), para o aluno refazer o
    cálculo.
  - Categorias com medidor e explicação.
  - Lista ordenada por prioridade, com filtro por tipo (`aria-pressed`) e anúncio da contagem.
- **Resumo no Painel**: nota, número de recomendações e as de prioridade alta. O botão "Ver recomendações" abre a aba
  e move o foco para ela (o `Tabs` ganhou modo controlado).
- **Abas no celular** em grade 2×2: as quatro ficam visíveis sem rolagem.
- **Regra de camadas aplicada pelo ESLint:** o `core` não pode importar `@/lib`, `@/features`, React nem Next.
  Conferido: uma importação proibida plantada de propósito é barrada.

### Validação

- Valores conferidos à mão:
  - Cada categoria em casos-limite (limites de 0–10, renormalização, indisponibilidade).
  - PDF sintético: 6,445 ≈ **6,4**.
  - Horas por período necessárias: 2.520 h ÷ 9 = 280 h; 2.100 h ÷ 8 ≈ 263 h; 420 h ÷ 3 = 140 h.
- **Histórico real:**
  - Só invariantes no teste versionado: nota disponível, categorias em 0–10, toda recomendação com evidência, nenhum
    texto quebrado.
  - Leitura humana dos textos gerados feita apenas no espaço de trabalho, sem valores em arquivos versionados. Essa
    leitura motivou 2 correções (abaixo).
- Axe sem violações nas 4 abas (claro e escuro); sem rolagem horizontal de 320 a 1280 px; sem erros de console nem
  violações de CSP.

### Notas por funcionalidade

| Funcionalidade | Rodada 1 | Rodada 2 | Observação |
|---|---:|---:|---|
| Cálculo da nota | 9,5 | 9,9 | Residual: pesos e fórmulas são convenções do app (documentadas e mostradas na tela) |
| Transparência da nota (conta, explicações) | 8,5 | 10,0 | Faltava a conta para conferir 6,4; cartão com espaço vazio |
| Regras de recomendação | 8,8 | 10,0 | Ritmo "depois do mínimo" sem ação para quem já passou do mínimo; prioridade alta para frequência já resolvida |
| Linguagem (pt-BR, sem presumir) | 8,5 | 9,9 | "É a mais evitável" presumia a causa; concordância "essas disciplinas" com 1 item. Residual: conselhos genéricos (monitoria) condicionados a "se a sua instituição oferecer" |
| Aba e resumo no Painel | 9,5 | 10,0 | — |
| Acessibilidade | 9,0 | 10,0 | Nome acessível do filtro saía "Todas3" (sem espaço) |
| Responsividade e modo escuro | 8,8 | 10,0 | A 320 px o ícone espremia o texto e a conta quebrava no meio da expressão |
| Privacidade | 10,0 | 10,0 | Teste do histórico real só com invariantes |
| Testes e regressão | 9,5 | 10,0 | — |
| **Média** | **9,12** | **9,98** | |

### Problemas encontrados → corrigidos (rodada 1)

1. **Texto presumia a causa** ("reprovação por frequência é a mais evitável"): removido.
2. **Prioridade da frequência:** era alta mesmo quando a disciplina já tinha sido cumprida depois. Agora é média nesse
   caso, com "cumprida depois" na evidência.
3. **Ritmo:** quem já passou do prazo mínimo recebia "conclusão depois do mínimo", sem ação possível. Nova regra "Reta
   final", com as horas mínimas por período para cumprir o máximo.
4. **Concordância:** "essas disciplinas já foram cumpridas" com uma só disciplina.
5. **Transparência:** criado o quadro "A conta", com 3 casas para que a soma feche exatamente (6,445 ≈ 6,4).
6. **Acessibilidade:** o nome acessível dos filtros juntava rótulo e número ("Todas3").
7. **Celular:** abas em grade 2×2; ícone da recomendação na linha do tipo; expressões da conta sem quebra.

### Decisões técnicas

- `analyzeHistory` passou a devolver `score` e `recommendations` (agora obrigatórios em `AnalysisResult`). O módulo
  `recommendations` depende só de `domain`, então não há ciclo com `analysis`.
- O core gera os textos com formatação pt-BR própria (`recommendations/text.ts`), porque não pode importar `@/lib`.
- As regras são funções puras injetáveis em `recommend(history, indicators, rules)`, o que facilita testar e estender.

---

## ETAPA 7 — Refinamento e auditoria final

**Status:** CONCLUÍDA · **Média final:** 9,96/10 (rodada 1: 9,52)

### Como o refinamento foi escolhido

Os itens vieram de evidência, não de impressão:
- os riscos residuais registrados nas etapas anteriores;
- uma auditoria nova do app inteiro (Lighthouse nas 3 páginas, tamanho dos pacotes, dependências, código sem uso,
  revisão visual de todas as telas e estados);
- um teste de robustez criado nesta etapa.

### Implementado

- **Imprimir ou salvar em PDF** (novo). A análise some ao recarregar, e antes não havia como guardá-la.
  - O botão usa a impressão do próprio navegador; nada é enviado.
  - As 4 abas saem em sequência, cada uma com título.
  - Saem da impressão: menu, rodapé, abas, filtros e botões.
  - Tema claro mesmo com o sistema em modo escuro, e as cores dos gráficos são preservadas.
  - Os gráficos são **redesenhados na largura do papel** (texto legível), em vez de encolher o desenho da tela.
  - O cabeçalho impresso diz "não é um documento oficial", com a data. Se a lista de disciplinas estiver filtrada, o
    papel avisa.
  - A página de privacidade explica que o PDF gerado contém nome e matrícula.
- **Teste de robustez:** 420 documentos corrompidos com semente fixa (linhas removidas, duplicadas ou embaralhadas;
  textos trocados por lixo como "NaN", "1e309", "∞" e números negativos), a partir de 6 fixtures e do histórico real.
  - Cada um precisa ser recusado com erro controlado ou analisado sem número inválido e sem texto gerado quebrado.
  - Não apareceu nenhuma exceção inesperada.
  - O teste foi validado com um defeito plantado (`NaN h` numa recomendação), que ele pegou.
- **Formatação:** Prettier configurado (`.prettierrc.json`), código formatado e `format:check` incluído no `verify`.
- **Tooltip do gráfico de evolução** (residual da Etapa 5): fica na metade oposta ao ponto ativo e nunca cobre o ponto
  em leitura.
- **Limpeza:** removidos a mensagem "próximas etapas em desenvolvimento", o código de erro `STAGE_UNAVAILABLE` (sem
  uso) e comentários que tratavam etapas prontas como futuras.
- **README final:** o que o app faz, privacidade, como rodar em produção, verificação de saúde e limitações conhecidas.

### Auditoria do app inteiro

| Área | Resultado |
|---|---|
| Lighthouse (simulado, celular) | Desempenho 93–96 · Acessibilidade 100 · Boas práticas 100 · SEO 100 (60 em `/analise`, que não é indexada de propósito por ser página pessoal) |
| LCP | 3 s no modo simulado. Investigado com limitação real: **1,6 s** (igual ao FCP), nota 98. A diferença é artefato do modelo de simulação |
| JavaScript inicial | Base do Next/React; o pdf.js (~380 kB gzip) só é baixado quando o aluno escolhe o arquivo |
| Dependências | 0 vulnerabilidades em produção. Desenvolvimento: `braces` via `eslint-config-next`, sem versão corrigida publicada (risco aceito, já registrado) |
| Código sem uso (knip) | Nenhum arquivo sem uso. As exportações sem consumidor são a API pública dos módulos (tipos e constantes), mantidas de propósito |
| Revisão visual | Início (vazio, arquivo escolhido, erro), privacidade, 404, análise vazia, 4 abas (claro, escuro, 320/375/1280 px) e PDF impresso página a página |

### Notas finais por funcionalidade (app completo)

| Funcionalidade | Rodada 1 | Rodada 2 | Observação |
|---|---:|---:|---|
| Upload e leitura do PDF | 10,0 | 10,0 | — |
| Interpretação do histórico (parser) | 9,9 | 9,9 | Residual: outras instalações do SIGAA podem exigir ajustes (documentado) |
| Análise e indicadores | 10,0 | 10,0 | — |
| Painel e gráficos | 9,8 | 10,0 | Tooltip agora na metade oposta ao ponto ativo |
| Nota e recomendações | 9,9 | 9,9 | Residual: pesos e regras são convenções do app (documentadas e mostradas na tela) |
| Imprimir ou salvar PDF | 8,0 | 10,0 | Na 1ª versão só a aba ativa saía (cascata de camadas do CSS), os gráficos ficavam com texto de ~7 px e o título "Disciplinas" saía duplicado |
| Robustez | 9,0 | 10,0 | Não havia teste com entradas corrompidas; agora são 420 casos, sem nenhuma falha |
| Desempenho | 9,8 | 9,8 | Residual: sem cache de voltar/avançar (`no-store`, consequência da CSP com nonce) |
| Acessibilidade | 10,0 | 10,0 | — |
| Segurança e privacidade | 9,8 | 9,9 | Residual: alerta só de desenvolvimento (`braces`), sem correção publicada |
| Qualidade de código | 9,0 | 10,0 | Prettier instalado mas sem uso (91 arquivos fora do padrão); restos de etapas anteriores |
| Documentação | 9,0 | 10,0 | README sem produção, privacidade nem limitações |
| **Média** | **9,52** | **9,96** | |

### Problemas encontrados → corrigidos (rodada 1)

1. **Impressão só da aba ativa:** o preflight do Tailwind esconde `[hidden]` com `!important` dentro de `@layer base`,
   e um `!important` em camada vence um `!important` fora dela. A regra de impressão foi para a mesma camada, com
   especificidade maior.
2. **Gráficos ilegíveis no papel:** eram desenhados na largura da tela e encolhidos. Agora são redesenhados em 660 px
   nos eventos `beforeprint` e `matchMedia('print')` (com `flushSync`, para ficarem prontos antes da paginação).
3. **Título duplicado** na impressão da aba Disciplinas: cada aba pode dispensar o título de impressão.
4. **Prettier sem configuração nem uso:** configurado, aplicado e verificado no `verify`.
5. **Restos de etapas anteriores** (mensagem, código de erro sem uso, comentários desatualizados).
6. **README incompleto.**

Falso positivo investigado e descartado: o LCP de 3 s do Lighthouse simulado (com limitação real, 1,6 s).

---

## Correção pós-entrega — leitura falhava no Safari

**Relato:** todo histórico analisado mostrava "O PDF parece estar corrompido". Pelo registro enviado, era o modo de
desenvolvimento no **Safari** (pedidos de `apple-touch-icon`), com falha na etapa de leitura em menos de meio segundo.

**Causas:**
1. **Worker do pdf.js empacotado pelo Turbopack.** O carregador de worker do Turbopack busca os pedaços com
   `importScripts` (e `eval` em desenvolvimento), no build de produção também. O Safari aplica a CSP estrita do app
   (`'strict-dynamic'`) a esse carregamento, e o leitor nem iniciava. Os testes de navegador só rodavam no motor do
   Chrome, que não bloqueia.
2. **Mensagem enganosa.** Qualquer erro desconhecido do leitor era mostrado como "PDF corrompido", o que escondia a
   causa 1.

**Correção:**
- O worker passou a ser um arquivo estático autocontido, servido pelo próprio app (`/pdfjs/...`), sem `importScripts`
  nem `eval`.
- Falhas do leitor têm mensagem própria ("Não conseguimos ler o PDF neste navegador"), com botão para tentar de novo,
  e o registro passa a trazer o tipo do erro.

**Validação:**
- Produção e desenvolvimento (histórico sintético e real) verificados no Chrome. Não foi possível rodar o WebKit neste
  ambiente; a confirmação no Safari fica com o usuário.
- Novos testes: mapeamento de erros, cópia idêntica do worker, worker sem `importScripts` e E2E conferindo a URL e o
  tipo do worker.
- `verify` completo: 407 unitários e 107 E2E.

**Lição registrada:** a guarda de privacidade barrou, antes do commit, um número real que eu havia digitado como
exemplo num teste. Ele foi trocado por um número fictício.

---

## Redesenho visual e de linguagem (a pedido)

**Pedido:** deixar o app mais humano, com tom acadêmico e sem a "cara de aplicativo feito por IA", com o visual
baseado na vida acadêmica da UFPB Campus IV, em Rio Tinto.

**Decisões do usuário:**
- referências do lugar, sem marcas oficiais da UFPB;
- manter o nome Trilha Acadêmica;
- falar com o Campus IV, mas continuar funcionando com qualquer histórico do SIGAA;
- assinar com o nome do autor.

**Feito:**
- **Visual:** papel e tinta, tijolo, mangue e estuário (gráficos revalidados para daltonismo e contraste); serifa
  acadêmica nos títulos e textos; fios em vez de sombras; seções numeradas.
- **Desenhos originais:** a marca (telhado em serra e chaminé) e a paisagem de Rio Tinto no rodapé. Saíram os ícones
  típicos de "IA", como as estrelinhas (*sparkles*) e a lâmpada.
- **Linguagem:** textos reescritos em registro acadêmico e próximo — "Uma leitura atenta do seu histórico acadêmico",
  "componentes curriculares", "integralização", "Observações sobre o percurso". As abas passaram a se chamar Panorama,
  Observações, Disciplinas e Dados lidos.
- **Página Sobre:** a origem do projeto e o lugar (CCAE desde 2006; a unidade de Rio Tinto começou numa antiga fábrica
  de tecidos; a cidade-fábrica da Companhia de Tecidos Rio Tinto, 1917–1924; a APA da Barra do Rio Mamanguape), com
  referências.
- **Impressão:** títulos de seção não ficam mais sozinhos no pé da página.

**Validação:**
- `verify` completo: 407 unitários e 113 E2E, com axe em todas as páginas e abas (claro e escuro) e sem rolagem de
  320 a 1920 px.
- Revisão visual de todas as telas e do PDF impresso.

---

## Documentação nas normas da ABNT (a pedido)

Versão da documentação do projeto para o Trabalho de Conclusão de Curso (Sistemas de Informação, UFPB Campus IV;
orientadora Profa. Adriana Clericuzi), em `docs/documentacao-do-projeto-abnt.docx` e `.pdf`:

- A4, margens de 3 cm (superior e esquerda) e 2 cm (inferior e direita); Times New Roman 12; espaçamento 1,5; texto
  justificado com recuo de 1,25 cm (NBR 14724).
- Capa e folha de rosto (natureza do trabalho recuada a 8 cm, orientadora); sumário gerado a partir dos títulos.
- Seções numeradas (NBR 6024): primárias em negrito e maiúsculas, iniciando em página nova; secundárias em maiúsculas.
- Paginação contada a partir da folha de rosto e impressa no canto superior direito a partir da Introdução.
- 12 figuras com "Figura N – título" acima e "Fonte: elaborado pelo autor (2026)." abaixo; registro de mudanças como
  Quadro 1; citações autor-data (NBR 10520) e referências (NBR 6023).
- Capturas apenas do histórico fictício. O documento online continua sendo a versão de trabalho.

---

## Encerramento

As 7 etapas estão concluídas, todas com média ≥ 9,0 após auditoria. Para evoluir o app, os pontos de extensão
planejados (conta e histórico salvo, OCR, outros sistemas acadêmicos, simulação de CRA, relatórios) estão em
`docs/ARCHITECTURE.md`.

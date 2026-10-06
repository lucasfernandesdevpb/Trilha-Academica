# PROJECT_STATUS — Trilha Acadêmica

> Analisador de desempenho acadêmico a partir do histórico do SIGAA.
> Arquitetura: `docs/ARCHITECTURE.md` · Processo de testes: `docs/TESTING.md`

## Resumo

| Etapa | Status | Média |
|---|---|---:|
| 1 — Estrutura, layout, navegação, página inicial, upload | ✅ **CONCLUÍDA** | **9,48** |
| 2 — Leitura do PDF (extração, validação, formato) | ⏸️ AGUARDANDO histórico real de referência | — |
| 3 — Parser acadêmico | ⏳ Pendente | — |
| 4 — Análise (CRA, estatísticas, evolução) | ⏳ Pendente | — |
| 5 — Dashboard (cards, gráficos, tabelas) | ⏳ Pendente | — |
| 6 — Recomendações e nota de desempenho | ⏳ Pendente | — |
| 7 — Refinamento | ⏳ Pendente | — |

---

## ETAPA 1 — Estrutura

**Status:** CONCLUÍDA · **Média final:** 9,48/10 (2 rodadas)

### Implementado

- Projeto Next.js 16 + React 19 + TypeScript strict + Tailwind 4 (fontes auto-hospedadas).
- Arquitetura em camadas: `app → features → services → core` (ver `docs/ARCHITECTURE.md`).
- **Modelos de domínio** completos e tipados: `Field<T>` (encontrado/ausente), `AcademicTerm`, `Discipline`
  (9 situações normalizadas + texto original), `Student`, `Course`, `AcademicHistory`, `OfficialIndices`,
  `CraValue` (oficial × estimado com fórmula), `Indicators`, `Recommendation` (com evidências), `PerformanceScore`.
- **Erros**: 15 códigos estáveis, cada um com título e descrição em pt-BR.
- **Pipeline** genérico de 5 etapas com progresso, cancelamento, erros tipados e "Em breve" para etapas futuras.
- **Upload**: clique, teclado e arrastar-e-soltar; validação de extensão, MIME, tamanho (10 MB), arquivo
  vazio, múltiplos arquivos e **assinatura `%PDF-`** (detecta arquivo renomeado/corrompido).
- **Páginas**: Início (hero + upload + "Como funciona"), Minha análise (estado vazio), Privacidade, 404, erro global.
- Layout responsivo com menu móvel (Esc fecha), link "Pular para o conteúdo", tema claro/escuro automático.
- **Segurança/privacidade**: CSP, cabeçalhos de segurança, sem `X-Powered-By`, logger que bloqueia dados
  pessoais, sessão só em memória, API `/api/health` como base do backend.

### Testes realizados (rodada final)

| Suíte | Resultado |
|---|---|
| TypeScript strict | ✅ 0 erros |
| ESLint | ✅ 0 avisos |
| Vitest (unidade + componentes) | ✅ 65/65 |
| Playwright desktop + celular | ✅ 55 passaram · 7 ignorados por design (ex.: teste de teclado físico só no desktop) |
| axe-core WCAG 2.2 AA (4 páginas + estados de upload, claro e escuro) | ✅ 0 violações |
| Rolagem horizontal em 7 larguras (320→1920) × 4 páginas | ✅ nenhuma |
| Build de produção | ✅ |
| Revisão visual (10 capturas: desktop/tablet/celular, claro/escuro, todos os estados) | ✅ |

### Notas por funcionalidade

| Funcionalidade | Rodada 1 | Rodada 2 (final) |
|---|---:|---:|
| Estrutura e arquitetura | 9,5 | 9,5 |
| Navegação e layout | 9,1 | 9,4 |
| Página inicial | 8,1 | 9,6 |
| Upload (clique / teclado / arrastar) | 8,7 | 9,6 |
| Validação do arquivo | 9,6 | 9,6 |
| Progresso do processamento | 9,2 | 9,2 |
| Tratamento de erros | 9,2 | 9,5 |
| Responsividade | 8,5 | 9,6 |
| Acessibilidade | 9,4 | 9,5 |
| Segurança e privacidade | 9,3 | 9,3 |
| Testes automatizados | 8,4 | 9,5 |
| **Média** | **9,00** | **9,48** |

Rodada 1 ficou no limite (9,00) com defeitos médios abertos — todos foram corrigidos antes de concluir.

### Problemas encontrados → corrigidos

| # | Problema (rodada 1) | Severidade | Correção | Teste de regressão |
|---|---|---|---|---|
| 1 | Hero no celular: link "Como tratamos seus dados" virava coluna separada; ícone encolhia | Médio | Texto + link num único bloco inline; ícones `shrink-0` | Captura revisada + alvo de toque/overflow |
| 2 | Rodapé: "Saiba mais" quebrava em coluna própria | Menor | Mesmo padrão inline | Captura revisada |
| 3 | Título do hero "saltava" quando o card crescia durante o processamento | Menor | Alinhamento pelo topo | E2E mede posição do título antes/depois |
| 4 | Duplo clique em "Analisar" podia processar duas vezes | Médio | Guarda por `AbortController` ativo | Teste de componente |
| 5 | Contorno de foco duplo no alerta de resultado (foco programático) | Menor | `[tabindex=-1]:focus` sem contorno; estilos base em `@layer base` | axe + captura |
| 6 | E2E reaproveitava servidor antigo (testava build desatualizado) | Médio | `reuseExistingServer: false` | — |
| 7 | Seletores E2E ambíguos com o anunciador de rota do Next (`role=alert`) | Menor | Seletores escopados na região de upload | — |
| 8 | Conflito de versão `playwright-core` (axe × Playwright) quebrava o typecheck | Menor | `overrides` no package.json | typecheck |
| 9 | Build falhava ao baixar fontes do Google | Médio | Fontes Geist auto-hospedadas (também melhora a privacidade) | E2E: nenhum recurso de terceiros |

### Limitações conhecidas (não bloqueantes)

- Menu móvel não fecha ao tocar fora dele (fecha com Esc, ao navegar ou pelo botão).
- CSP usa `'unsafe-inline'` para scripts do Next (documentado em ARCHITECTURE.md).
- Após "Analisar", apenas a etapa "Arquivo recebido" é real; as demais aparecem como "Em breve" — intencional.

### Decisões técnicas importantes

1. **Processamento 100% no navegador** — o PDF nunca sai do dispositivo; `core` puro permite levar para o servidor depois.
2. **`Field<T>`** em todo dado extraído — impossível "inventar" um dado sem que o tipo acuse.
3. **CRA oficial × estimado** modelado no tipo, com fórmula obrigatória quando estimado.
4. **Sessão só em memória** — recarregar apaga a análise (explicado ao usuário).
5. **Pipeline com handlers registráveis** — novas etapas/formatos sem tocar no orquestrador.

---

## ETAPA 2 — Leitura do PDF

**Status:** AGUARDANDO INSUMO

**Bloqueio:** é necessário um histórico real do SIGAA (pode ter nome/matrícula tarjados) para que a
extração e a detecção de formato sejam baseadas no layout real, e não em suposições.

**Plano:**
- `pdfjs-dist` em Web Worker; extração de itens de texto **com coordenadas**, reconstrução de linhas por proximidade.
- Erros: PDF corrompido, protegido por senha, sem texto (digitalizado), muito grande em páginas.
- Detector de formato SIGAA por pontuação de sinais (cabeçalhos, rótulos, padrões de período `AAAA.P`),
  sem posições fixas; resultado `sigaa` / `unknown` com nível de confiança.
- Fixtures: o PDF real (fora do repositório, se contiver dados pessoais) + PDFs sintéticos derivados dele.

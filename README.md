# Trilha Acadêmica

Analise seu desempenho acadêmico a partir do histórico do **SIGAA** em PDF: indicadores, gráficos, uma nota de
desempenho explicada e recomendações com evidências — com o arquivo processado **no seu navegador**, sem envio a
servidores.

> Ferramenta independente, sem vínculo oficial com o SIGAA ou com instituições de ensino. Os índices oficiais são
> sempre os do próprio histórico.

Feito por Lucas Fernandes Campos Lira, estudante da UFPB, Campus IV, em Rio Tinto (PB). O visual se inspira na paisagem de Rio
Tinto e do estuário do Mamanguape; não usa marcas oficiais da UFPB.

## O que o aplicativo faz

1. **Lê o PDF no navegador** (pdf.js num Web Worker), confere se é um histórico do SIGAA completo e recusa, com uma
   mensagem clara, arquivos protegidos, corrompidos, sem texto, de outro sistema ou incompletos.
2. **Interpreta os dados**: curso, períodos, disciplinas, notas, situações, carga horária, equivalências e o CRA
   oficial. O que não está no documento aparece como "não encontrado" — nada é presumido.
3. **Calcula indicadores** com procedência explícita (**Oficial**, **Calculado** ou **Estimativa**): CRA, médias,
   aprovação, progresso, evolução por período, tendência, quedas, dificuldades e ritmo de integralização.
4. **Mostra um painel** com gráficos acessíveis (cada um com tabela equivalente e navegação por teclado).
5. **Avalia e recomenda**: nota de desempenho de 0 a 10 em cinco categorias, com a conta à vista, e recomendações
   ordenadas por prioridade, cada uma com os dados do histórico que a sustentam.
6. **Imprime ou salva em PDF** a análise inteira (tema claro, sem controles), pela impressão do próprio navegador.

## Privacidade

- O arquivo e os dados extraídos **não saem do navegador** e **não são armazenados** (nem servidor, nem cookies, nem
  armazenamento local). A análise some ao recarregar a página.
- Registros técnicos contêm só códigos de erro e tempos — nunca nome, matrícula, notas ou conteúdo do histórico.
- CSP estrita com nonce por requisição; demais cabeçalhos de segurança em `next.config.ts`.

Detalhes: página `/privacidade` do app e [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#segurança-e-privacidade).

## Requisitos

- Node.js 22.13+ (exigência do pdf.js 6)

## Como rodar

```bash
npm install
npm run dev          # desenvolvimento: http://localhost:3000
```

Produção:

```bash
npm run build
npm start            # porta 3000 (ou: npm start -- -p 8080)
```

O app precisa de um **servidor Node** (não é exportável como site estático): o nonce da CSP é gerado por requisição
em `src/proxy.ts`. Não há variáveis de ambiente obrigatórias. `GET /api/health` responde com `"status": "ok"` para
verificações de saúde.

## Qualidade

```bash
npm run verify       # typecheck + lint + formatação + testes + auditoria de dependências + build + E2E
npm run format       # aplica a formatação (Prettier)
npm run test:coverage
```

Para os testes E2E na primeira vez: `npx playwright install chromium`.

Para testar com o seu próprio histórico sem versioná-lo, copie o PDF para
`tests/fixtures/private/historico-real.pdf` (a pasta é ignorada pelo Git). Um teste de guarda falha se qualquer
arquivo versionado contiver dados pessoais desse histórico.

## Limitações conhecidas

- Testado automaticamente no motor do Chrome (desktop e celular). O leitor de PDF foi ajustado para o Safari (worker
  estático, sem `importScripts`), mas o Safari não roda na suíte automática.
- Validado com o layout do SIGAA de uma instituição real e com layouts fictícios variados; outras instalações do SIGAA
  podem exigir ajustes no parser (veja "Novas instalações do SIGAA" em `docs/ARCHITECTURE.md`).
- PDFs digitalizados (imagem, sem texto) não são suportados.
- O recálculo do CRA pode diferir do oficial, porque o SIGAA usa critérios que não aparecem no documento; por isso o
  valor oficial sempre tem prioridade (`docs/METRICS.md`).
- A nota de desempenho e as recomendações seguem regras fixas e documentadas do aplicativo. Não são avaliações
  oficiais nem substituem a orientação da coordenação do curso.

## Documentação

**Documentação do projeto, com imagens:** [Trilha Acadêmica — documentação do projeto](https://claude.ai/code/artifact/70b34322-5671-4e27-8684-c1dbb4fa7cd5).

Cópia em PDF, guardada no repositório: [`docs/documentacao-do-projeto.pdf`](docs/documentacao-do-projeto.pdf).

Versão nas normas da ABNT, para o Trabalho de Conclusão de Curso (capa, folha de rosto, sumário, Times New Roman 12,
texto justificado, figuras com fonte e referências): [`docs/documentacao-do-projeto-abnt.docx`](docs/documentacao-do-projeto-abnt.docx)
e [`docs/documentacao-do-projeto-abnt.pdf`](docs/documentacao-do-projeto-abnt.pdf).

> **Regra do projeto:** toda nova funcionalidade do app ganha uma seção nesse documento (com capturas feitas a partir
> do histórico fictício, nunca de um histórico real) e uma linha no **Registro de mudanças**, no fim dele. Depois de
> atualizar o documento, exporte de novo o PDF para `docs/documentacao-do-projeto.pdf` e acrescente a mesma seção e a
> mesma linha (Quadro 1) à versão ABNT, gerando de novo o `.docx` e o `.pdf`.

Documentação técnica, aqui no repositório:

- [`PROJECT_STATUS.md`](PROJECT_STATUS.md) — andamento, notas de cada etapa, problemas e correções
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — stack, camadas, decisões e pontos de extensão
- [`docs/TESTING.md`](docs/TESTING.md) — processo de testes e critérios objetivos de nota
- [`docs/METRICS.md`](docs/METRICS.md) — definição de cada indicador, da nota de desempenho e das recomendações

/**
 * Trilha Acadêmica — Formulário de validação com usuários (TCC)
 * Autor: Lucas Fernandes Campos Lira — Sistemas de Informação, UFPB Campus IV
 *
 * COMO USAR
 * 1. Acesse https://script.google.com e clique em "Novo projeto".
 * 2. Apague o conteúdo do editor e cole este arquivo inteiro.
 * 3. Na barra de cima, escolha a função "criarFormulario" e clique em "Executar".
 * 4. Autorize o acesso à sua conta Google quando for pedido.
 * 5. Abra "Registro de execução": aparecem o link de edição, o link para enviar aos
 *    voluntários e o link da planilha de respostas. O formulário também fica no seu Drive.
 *
 * Mapeamento para a fundamentação teórica (não aparece para os voluntários):
 *   Seção 3 (Funcionamento)          → validade técnica: a leitura do dado está correta?
 *   Seção 4 (Do dado à informação)   → DIKW (Ackoff, 1989): o dado bruto virou informação compreensível?
 *   Seção 5 (Da informação à decisão)→ utilidade percebida (TAM, Davis, 1989) e apoio à decisão
 *   Seção 6 (Uso e confiança)        → facilidade de uso percebida (TAM) e confiança/privacidade
 */

const LIKERT = [
  "1 - Discordo totalmente",
  "2 - Discordo",
  "3 - Neutro",
  "4 - Concordo",
  "5 - Concordo totalmente",
];

function likert(form, title, help, rows) {
  form
    .addGridItem()
    .setTitle(title)
    .setHelpText(help || "")
    .setRows(rows)
    .setColumns(LIKERT)
    .setRequired(true);
}

function escolha(form, title, options, opts) {
  const item = form.addMultipleChoiceItem().setTitle(title);
  item.setChoices(options.map((o) => item.createChoice(o)));
  if (opts && opts.outro) item.showOtherOption(true);
  if (opts && opts.help) item.setHelpText(opts.help);
  item.setRequired(!(opts && opts.opcional));
  return item;
}

function caixas(form, title, options, opts) {
  const item = form.addCheckboxItem().setTitle(title);
  item.setChoices(options.map((o) => item.createChoice(o)));
  if (opts && opts.outro) item.showOtherOption(true);
  if (opts && opts.help) item.setHelpText(opts.help);
  item.setRequired(!(opts && opts.opcional));
  return item;
}

function criarFormulario() {
  const form = FormApp.create("Trilha Acadêmica — Avaliação com estudantes");
  form
    .setDescription(
      "Pesquisa do Trabalho de Conclusão de Curso de Lucas Fernandes Campos Lira " +
        "(Sistemas de Informação — UFPB, Campus IV), sob orientação da Profa. Adriana Clericuzi.\n\n" +
        "O objetivo é avaliar se o aplicativo Trilha Acadêmica transforma os dados do histórico do SIGAA " +
        "em informação útil para o estudante. Leva cerca de 5 minutos.\n\n" +
        "Antes de responder, use o aplicativo com o seu histórico. O PDF é lido apenas no seu navegador: " +
        "ele não é enviado ao pesquisador nem a nenhum servidor.\n\n" +
        "Este formulário NÃO coleta nome, e-mail, matrícula, notas ou CRA. Não escreva dados pessoais nas respostas.",
    )
    .setCollectEmail(false)
    .setAllowResponseEdits(false)
    .setShowLinkToRespondAgain(false)
    .setProgressBar(true)
    .setConfirmationMessage(
      "Obrigado pela participação! Suas respostas ajudam a avaliar e melhorar o Trilha Acadêmica.",
    );

  // ---------- 1. Consentimento ----------
  const consent = form
    .addMultipleChoiceItem()
    .setTitle("Termo de consentimento")
    .setHelpText(
      "A participação é voluntária e anônima. Você pode desistir a qualquer momento, sem prejuízo. " +
        "As respostas serão usadas apenas de forma agregada (percentuais e gráficos) no Trabalho de Conclusão " +
        "de Curso. Nenhum dado do seu histórico é coletado. Você concorda em participar?",
    )
    .setRequired(true);
  consent.setChoices([
    consent.createChoice("Sim, li e concordo em participar", FormApp.PageNavigationType.CONTINUE),
    consent.createChoice("Não concordo", FormApp.PageNavigationType.SUBMIT),
  ]);

  // ---------- 2. Perfil ----------
  form.addPageBreakItem().setTitle("Perfil").setHelpText("Perguntas gerais, sem identificação.");
  escolha(form, "Qual é o seu curso?", ["Sistemas de Informação"], { outro: true });
  escolha(form, "Em que período você está?", [
    "1º ou 2º período",
    "3º ou 4º período",
    "5º ou 6º período",
    "7º ou 8º período",
    "9º período ou mais",
  ]);
  escolha(form, "Em qual dispositivo você usou o aplicativo?", ["Computador", "Celular", "Tablet"]);
  escolha(form, "Em qual navegador?", ["Chrome", "Safari", "Firefox", "Edge", "Não sei"], { outro: true });
  escolha(form, "Antes de usar o aplicativo, com que frequência você analisava o seu histórico do SIGAA?", [
    "Nunca",
    "Raramente (só quando precisava do documento)",
    "Às vezes (cerca de uma vez por semestre)",
    "Frequentemente (mais de uma vez por semestre)",
  ]);

  // ---------- 3. Funcionamento ----------
  form
    .addPageBreakItem()
    .setTitle("Funcionamento")
    .setHelpText("Compare o que o aplicativo mostrou com o seu histórico em PDF.");
  escolha(form, "O aplicativo conseguiu ler o seu histórico?", [
    "Sim, na primeira tentativa",
    "Sim, mas só depois de tentar de novo",
    "Não: apareceu uma mensagem de erro",
    "Não: a página travou ou não respondeu",
  ]);
  escolha(form, "Quanto tempo, aproximadamente, a leitura levou?", [
    "Menos de 10 segundos",
    "Entre 10 e 30 segundos",
    "Entre 30 segundos e 1 minuto",
    "Mais de 1 minuto",
    "Não terminou",
  ]);
  escolha(form, "As disciplinas, notas e situações mostradas conferem com o seu histórico?", [
    "Sim, todas conferem",
    "Quase todas (1 ou 2 diferenças)",
    "Várias estão diferentes",
    "Não conferi",
  ]);
  escolha(form, "O CRA mostrado pelo aplicativo confere com o do seu histórico?", [
    "Sim",
    "Não",
    "Não conferi",
  ]);
  caixas(
    form,
    "Se encontrou diferenças, em quais informações? (marque todas que se aplicam)",
    [
      "Nenhuma diferença",
      "Nomes ou códigos das disciplinas",
      "Notas",
      "Situação (aprovado, reprovado, trancado...)",
      "Períodos letivos",
      "Carga horária",
      "CRA",
      "Dados do curso (prazos, período atual...)",
    ],
    { outro: true },
  );

  // ---------- 4. Do dado à informação ----------
  form
    .addPageBreakItem()
    .setTitle("Do dado à informação")
    .setHelpText("Indique o quanto você concorda com cada afirmação.");
  likert(form, "Sobre a compreensão dos resultados", "", [
    "O Panorama me deu uma visão do meu percurso que eu não tinha olhando só o PDF.",
    "Os gráficos de evolução por período foram fáceis de entender.",
    "Ficou clara a diferença entre valores “Oficial”, “Calculado” e “Estimativa”.",
    "A nota de desempenho e a conta que a acompanha foram compreensíveis.",
    "As observações sobre o percurso correspondem à minha situação real.",
    "Os dados mostrados como evidência em cada observação a tornam convincente.",
  ]);

  // ---------- 5. Da informação à decisão ----------
  form
    .addPageBreakItem()
    .setTitle("Da informação à decisão")
    .setHelpText("Indique o quanto você concorda com cada afirmação.");
  likert(form, "Sobre a utilidade para decidir", "", [
    "O aplicativo me mostrou um ponto de atenção que eu não tinha percebido.",
    "Depois de usar o aplicativo, sei melhor o que priorizar no próximo período.",
    "O aplicativo me ajudou a entender se vou concluir o curso no prazo.",
    "Eu usaria a análise em uma conversa com a coordenação ou orientação do curso.",
  ]);
  caixas(
    form,
    "Você pretende tomar alguma decisão a partir do que viu? (marque todas que se aplicam)",
    [
      "Planejar melhor a próxima matrícula",
      "Priorizar disciplinas em que fui reprovado(a)",
      "Ajustar o ritmo para concluir no prazo",
      "Conversar com a coordenação ou orientação",
      "Melhorar o desempenho em algum tipo de disciplina",
      "Nenhuma decisão por enquanto",
    ],
    { outro: true },
  );

  // ---------- 6. Uso e confiança ----------
  form
    .addPageBreakItem()
    .setTitle("Uso e confiança")
    .setHelpText("Indique o quanto você concorda com cada afirmação.");
  likert(form, "Sobre a experiência de uso", "", [
    "Foi fácil enviar o histórico e chegar aos resultados.",
    "A linguagem do aplicativo foi clara, sem termos difíceis.",
    "Me senti seguro(a) de que meus dados não saíram do meu dispositivo.",
    "Eu usaria o aplicativo de novo (por exemplo, a cada semestre).",
    "Eu recomendaria o aplicativo a um colega.",
  ]);
  escolha(form, "Qual parte do aplicativo foi mais útil para você?", [
    "Panorama (CRA, progresso e números principais)",
    "Gráficos de evolução por período",
    "Nota de desempenho",
    "Observações sobre o percurso",
    "Lista de disciplinas por período",
    "Relatório para imprimir ou salvar em PDF",
  ]);
  form
    .addParagraphTextItem()
    .setTitle("Encontrou algum erro ou tem uma sugestão? (opcional)")
    .setHelpText("Não escreva nome, matrícula, notas ou outros dados pessoais.")
    .setRequired(false);

  // ---------- Planilha de respostas ----------
  const ss = SpreadsheetApp.create("Trilha Acadêmica — Respostas da avaliação");
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log("Editar o formulário:     " + form.getEditUrl());
  Logger.log("Link para os voluntários: " + form.getPublishedUrl());
  Logger.log("Planilha de respostas:    " + ss.getUrl());
}

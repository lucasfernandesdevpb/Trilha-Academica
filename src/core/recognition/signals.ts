/**
 * Sinais usados para reconhecer um histórico acadêmico e, em especial, do SIGAA.
 *
 * Reconhecemos por CONTEÚDO (padrões de texto), nunca por posição no PDF, porque
 * o layout muda entre instituições. Os padrões são aplicados ao texto "dobrado"
 * (minúsculas, sem acentos — ver `foldText`). Para suportar um novo layout, basta
 * acrescentar padrões aqui; os testes de reconhecimento garantem que os antigos
 * continuam funcionando.
 */

export interface Signal {
  readonly id: string;
  readonly description: string;
  readonly weight: number;
  /** Retorna verdadeiro se o sinal está presente no texto dobrado. */
  readonly test: (folded: string, ctx: SignalContext) => boolean;
}

export interface SignalContext {
  /** Metadado "Creator" do PDF, dobrado (ex.: "jasperreports (historicodiscente...)"). */
  readonly creator: string;
}

const count = (text: string, pattern: RegExp): number => text.match(pattern)?.length ?? 0;

/** Situações por extenso e as siglas usadas por várias instalações do SIGAA (APR, REPF, TRANC...). */
const STATUS_PATTERN =
  /\b(aprovad[oa]|reprovad[oa]|rep\.? ?(falta|nota|media)|reprovado por (falta|frequencia|media|nota)|trancad[oa]|matriculad[oa]|dispensad[oa]|aproveitad[oa]|equivalencia|cumpriu|incorporad[oa]|cancelad[oa]|apr|aprn|rep|repf|repmf|repn|tranc|canc|disp|matr|cump|incorp)\b/g;
const TERM_PATTERN = /\b(19|20)\d{2}\.[1-4]\b/g;

/** Sinais de que é um HISTÓRICO ACADÊMICO (qualquer sistema). */
export const ACADEMIC_SIGNALS: readonly Signal[] = [
  {
    id: "title",
    description: "Título 'Histórico Escolar/Acadêmico'",
    weight: 2,
    test: (t) => /historico (escolar|academico|do discente|analitico)/.test(t),
  },
  {
    id: "component_header",
    description: "Cabeçalho de componentes curriculares/disciplinas",
    weight: 2,
    test: (t) => /componentes? curricular(es)?|\bdisciplinas?\b/.test(t),
  },
  {
    id: "grade_table_header",
    description: "Tabela com carga horária, nota/média e situação",
    weight: 2,
    test: (t) =>
      t
        .split("\n")
        .some(
          (line) =>
            /\b(ch|c\.h\.|carga horaria)\b/.test(line) &&
            /situacao|resultado/.test(line) &&
            /nota|media|ano\/(sem|per)/.test(line),
        ),
  },
  {
    id: "status_words",
    description: "Pelo menos 3 situações de disciplina (aprovado, reprovado, trancado...)",
    weight: 2,
    test: (t) => count(t, STATUS_PATTERN) >= 3,
  },
  {
    id: "term_codes",
    description: "Pelo menos 3 períodos letivos no formato AAAA.P",
    weight: 1,
    test: (t) => count(t, TERM_PATTERN) >= 3,
  },
  {
    id: "registration",
    description: "Campo 'Matrícula'",
    weight: 1,
    test: (t) => /\bmatricula\s*:/.test(t),
  },
  {
    id: "academic_index",
    description: "Índice acadêmico (CRA, IRA, MC...)",
    weight: 1,
    test: (t) => /\b(cra|ira|mc|iea|coeficiente de rendimento)\b/.test(t),
  },
];

/** Sinais específicos do SIGAA. */
export const SIGAA_SIGNALS: readonly Signal[] = [
  {
    id: "sigaa_mention",
    description: "Menção ao SIGAA (ex.: link de verificação sigaa.<instituição>)",
    weight: 3,
    test: (t) => /\bsigaa\b/.test(t),
  },
  {
    id: "sigaa_report_metadata",
    description: "Metadado do relatório 'HistoricoDiscente' do SIGAA",
    weight: 3,
    test: (_t, ctx) => /historicodiscente/.test(ctx.creator),
  },
  {
    id: "verification_code",
    description: "Código de verificação de autenticidade",
    weight: 1,
    test: (t) => /codigo de verificacao|verificar (a )?autenticidade/.test(t),
  },
];

/** Pontuação mínima de sinais acadêmicos para considerar o documento um histórico. */
export const MIN_ACADEMIC_SCORE = 6;
/** Sinais acadêmicos obrigatórios (evidência de disciplinas cursadas). */
export const REQUIRED_ACADEMIC_SIGNALS = ["status_words"] as const;
/** Pontuação mínima de sinais SIGAA. Exige menção explícita OU metadado do relatório. */
export const MIN_SIGAA_SCORE = 3;
/**
 * Teto da pontuação SIGAA usada na confiança: menção e metadado são evidências
 * ALTERNATIVAS da mesma coisa (identidade SIGAA, peso 3) + código de verificação (1).
 */
export const SIGAA_CONFIDENCE_CAP = 4;

import type { AcademicHistory, Discipline, Indicators, Recommendation } from "../domain";
import { RECOMMENDATION_PARAMS as P } from "./constants";
import { dec, hours, joinList, pct, pl, pts, signed } from "./text";

/**
 * Regras de recomendação. Cada regra é uma função pura que olha só para dados do histórico
 * e dos indicadores; quando dispara, devolve uma recomendação com as EVIDÊNCIAS que a
 * sustentam. Sem dado, a regra não dispara — nunca se presume nada.
 */

export interface RuleContext {
  readonly history: AcademicHistory;
  readonly indicators: Indicators;
}

export type Rule = (ctx: RuleContext) => Recommendation | null;

const nameOf = (d: Discipline) => (d.name.status === "found" ? d.name.value : "Disciplina sem nome");
const codeOf = (d: Discipline) => (d.code.status === "found" ? d.code.value : null);
const label = (name: string, code: string | null) => (code ? `${name} (${code})` : name);
const termOf = (d: Discipline) => (d.term.status === "found" ? d.term.value : null);

/** Códigos cumpridos por aprovação, dispensa ou equivalência. */
function fulfilledCodes(history: AcademicHistory): Set<string> {
  const codes = new Set<string>(history.equivalences.map((e) => e.fulfilledCode));
  for (const d of history.disciplines) {
    const code = codeOf(d);
    if (code && (d.status === "approved" || d.status === "exempted")) codes.add(code);
  }
  return codes;
}

/** Reprovações ainda não resolvidas (sem aprovação, dispensa, equivalência nem nova matrícula). */
export const unresolvedFailures: Rule = ({ history, indicators }) => {
  const done = fulfilledCodes(history);
  const open = indicators.difficulties.filter((d) => !done.has(d.code) && !d.inProgress);
  if (open.length === 0) return null;
  const repeated = open.some((d) => d.failures >= 2);
  return {
    id: "unresolved-failures",
    kind: "attention",
    priority: "high",
    title: open.length === 1 ? "Uma reprovação ainda não resolvida" : `${open.length} reprovações ainda não resolvidas`,
    message:
      `Inclua ${joinList(open.map((d) => d.name))} no planejamento dos próximos períodos. Antes de cursar de novo, ` +
      "identifique o que levou à reprovação (nota ou frequência) e, se a sua instituição oferecer, busque apoio como " +
      "monitoria ou atendimento do professor." +
      (repeated ? " Onde já houve mais de uma reprovação, esse apoio faz ainda mais diferença." : ""),
    evidence: open.map(
      (d) =>
        `${label(d.name, d.code)}: ${pl(d.failures, "reprovação", "reprovações")} em ${pl(d.attempts, "tentativa", "tentativas")}, ainda sem aprovação.`,
    ),
  };
};

/** Disciplina reprovada que está sendo cursada de novo agora. */
export const retakeInProgress: Rule = ({ history, indicators }) => {
  const done = fulfilledCodes(history);
  const now = indicators.difficulties.filter((d) => d.inProgress && !done.has(d.code));
  if (now.length === 0) return null;
  return {
    id: "retake-in-progress",
    kind: "attention",
    priority: "medium",
    title: now.length === 1 ? "Disciplina reprovada em andamento" : "Disciplinas reprovadas em andamento",
    message: `Você está cursando de novo ${joinList(now.map((d) => d.name))}. Acompanhe de perto desde o início: frequência, avaliações parciais e, se precisar, apoio extra.`,
    evidence: now.map(
      (d) =>
        `${label(d.name, d.code)}: ${pl(d.failures, "reprovação anterior", "reprovações anteriores")}; matriculada agora.`,
    ),
  };
};

/** Reprovações por frequência. Prioridade alta só se alguma ainda não foi resolvida. */
export const attendanceFailures: Rule = ({ history }) => {
  const items = history.disciplines.filter((d) => d.status === "failed_attendance" || d.status === "failed_both");
  if (items.length === 0) return null;
  const done = fulfilledCodes(history);
  const isResolved = (d: Discipline) => {
    const code = codeOf(d);
    return code !== null && done.has(code);
  };
  const allResolved = items.every(isResolved);
  return {
    id: "attendance-failures",
    kind: "attention",
    priority: allResolved ? "medium" : "high",
    title: items.length === 1 ? "Uma reprovação por frequência" : `${items.length} reprovações por frequência`,
    message:
      "Reprovação por frequência depende da presença nas aulas, não da nota. Se a causa foi conflito de horário, " +
      "trabalho ou disciplinas demais no período, considere ajustar a quantidade de disciplinas por período." +
      (allResolved
        ? items.length === 1
          ? " Pelo histórico, essa disciplina já foi cumprida depois."
          : " Pelo histórico, essas disciplinas já foram cumpridas depois."
        : ""),
    evidence: items.map((d) => {
      const term = termOf(d);
      const what = d.status === "failed_both" ? "reprovada por nota e frequência" : "reprovada por frequência";
      return `${label(nameOf(d), codeOf(d))}${term ? ` em ${term}` : ""}: ${what}${isResolved(d) ? "; cumprida depois" : ""}.`;
    }),
  };
};

const trendEvidence = (t: NonNullable<Extract<Indicators["trend"], { status: "found" }>>["value"]) => [
  `Variação média de ${signed(t.slopePerTerm)} ponto por período, em ${t.termsConsidered} períodos com notas.`,
  `Média ${dec(t.earlyAverage, 2)} ${t.windowSize === 1 ? "no primeiro período" : `nos ${t.windowSize} primeiros períodos`} e ${dec(t.recentAverage, 2)} ${t.windowSize === 1 ? "no último" : `nos ${t.windowSize} últimos`}.`,
];

export const trendDown: Rule = ({ indicators: { trend } }) =>
  trend.status === "found" && trend.value.direction === "down"
    ? {
        id: "trend-down",
        kind: "evolution",
        priority: "high",
        title: "Médias em queda",
        message:
          "Suas médias por período vêm caindo. Vale rever o que mudou (quantidade de disciplinas, rotina de estudo, " +
          "compromissos fora da universidade) antes que isso pese mais no CRA.",
        evidence: trendEvidence(trend.value),
      }
    : null;

export const trendUp: Rule = ({ indicators: { trend } }) =>
  trend.status === "found" && trend.value.direction === "up"
    ? {
        id: "trend-up",
        kind: "strength",
        priority: "low",
        title: "Médias em alta",
        message: "Suas médias por período vêm subindo. Vale identificar o que funcionou e manter essas práticas.",
        evidence: trendEvidence(trend.value),
      }
    : null;

export const significantDrops: Rule = ({ indicators: { drops } }) =>
  drops.length === 0
    ? null
    : {
        id: "significant-drops",
        kind: "evolution",
        priority: "medium",
        title: drops.length === 1 ? "Queda acentuada entre dois períodos" : "Quedas acentuadas entre períodos",
        message:
          "A média caiu 1,5 ponto ou mais de um período para o seguinte. Lembrar o que aconteceu naquele período " +
          "(carga de disciplinas, trabalho, saúde) ajuda a evitar que se repita.",
        evidence: drops.map((d) => `De ${d.from} para ${d.to}: queda de ${pts(d.drop)} na média do período.`),
      };

/** Médias recentes acima ou abaixo do CRA: sinal da direção em que o CRA tende a ir. */
export const recentVersusCra: Rule = ({ indicators: { trend, cra } }) => {
  if (trend.status !== "found" || cra.status !== "found") return null;
  const { recentAverage, windowSize } = trend.value;
  const diff = recentAverage - cra.value.value;
  if (Math.abs(diff) < P.recentVsCraGap) return null;
  const up = diff > 0;
  return {
    id: up ? "recent-above-cra" : "recent-below-cra",
    kind: up ? "strength" : "evolution",
    priority: up ? "low" : "medium",
    title: up ? "Médias recentes acima do CRA" : "Médias recentes abaixo do CRA",
    message: up
      ? "Seus períodos mais recentes têm média acima do seu CRA. Mantendo esse nível, o CRA tende a subir aos poucos."
      : "Seus períodos mais recentes têm média abaixo do seu CRA. Se esse nível continuar, o CRA tende a cair aos poucos.",
    evidence: [
      `CRA ${cra.value.provenance === "official" ? "oficial" : "estimado"}: ${dec(cra.value.value, cra.value.decimals ?? 2)}.`,
      `Média ${windowSize === 1 ? "do último período com notas" : `dos ${windowSize} últimos períodos com notas`}: ${dec(recentAverage, 2)} (${signed(diff)}).`,
    ],
  };
};

/** Ritmo de integralização comparado aos prazos do curso (estimativa). */
export const pace: Rule = ({ indicators }) => {
  if (indicators.pace.status !== "found" || indicators.workload.pending.status !== "found") return null;
  const p = indicators.pace.value.value;
  const pending = indicators.workload.pending.value.value;
  const caveat = "Estimativa: não considera pré-requisitos, oferta de turmas nem regras de estágio/TCC.";
  const base = [
    `Carga horária pendente: ${hours(pending)}.`,
    `Média atual: ${hours(p.hoursPerPeriod)} por período em ${pl(p.completedPeriods, "período concluído", "períodos concluídos")}.`,
  ];
  const needed = (limit: number) =>
    limit > p.completedPeriods ? Math.ceil(pending / (limit - p.completedPeriods)) : null;

  if (p.projectedRemainingPeriods === 0)
    return {
      id: "pace-complete",
      kind: "organization",
      priority: "low",
      title: "Carga horária integralizada",
      message:
        "A carga horária exigida já está integralizada. Confira com a coordenação do curso se resta algum outro requisito para a conclusão.",
      evidence: [`Carga horária pendente: ${hours(pending)}.`],
    };

  if (p.status === "beyond_max" && p.maxPeriods !== undefined) {
    const n = needed(p.maxPeriods);
    return {
      id: "pace-beyond-max",
      kind: "organization",
      priority: "high",
      title: "Ritmo abaixo do necessário para o prazo máximo",
      message:
        `Mantendo o ritmo atual, a conclusão ficaria por volta do ${p.projectedFinalPeriod}º período, depois do prazo máximo (${p.maxPeriods}). ` +
        (n !== null
          ? `Para terminar até o ${p.maxPeriods}º período, seria preciso integralizar cerca de ${hours(n)} por período. `
          : "O prazo máximo já foi alcançado. ") +
        "Converse com a coordenação do curso para planejar as próximas matrículas.",
      evidence: [
        ...base,
        `Prazos do curso: mínimo ${p.minPeriods ?? "não informado"}, máximo ${p.maxPeriods} períodos.`,
        caveat,
      ],
    };
  }
  if (p.status === "within_max" && p.minPeriods !== undefined && p.maxPeriods !== undefined) {
    const nMin = needed(p.minPeriods);
    if (nMin === null) {
      // Já passou do prazo mínimo: o que importa é a reta final até o máximo.
      const nMax = needed(p.maxPeriods);
      return {
        id: "pace-final-stretch",
        kind: "organization",
        priority: "low",
        title: "Reta final dentro do prazo máximo",
        message:
          `Faltam ${hours(pending)}. Mantendo a média atual, você concluiria por volta do ${p.projectedFinalPeriod}º período, dentro do prazo máximo (${p.maxPeriods}).` +
          (nMax !== null
            ? ` Para garantir o prazo, basta integralizar ao menos cerca de ${hours(nMax)} por período.`
            : ""),
        evidence: [...base, `Prazos do curso: mínimo ${p.minPeriods}, máximo ${p.maxPeriods} períodos.`, caveat],
      };
    }
    return {
      id: "pace-within-max",
      kind: "organization",
      priority: "medium",
      title: "Conclusão prevista depois do prazo mínimo",
      message:
        `Mantendo o ritmo atual, a conclusão seria por volta do ${p.projectedFinalPeriod}º período: dentro do prazo máximo (${p.maxPeriods}), mas depois do mínimo (${p.minPeriods}).` +
        ` Para concluir no prazo mínimo, seriam necessárias cerca de ${hours(nMin)} por período.`,
      evidence: [...base, caveat],
    };
  }
  if (p.status === "within_regular" && p.minPeriods !== undefined)
    return {
      id: "pace-regular",
      kind: "strength",
      priority: "low",
      title: "Ritmo em dia",
      message: `Mantendo a média atual, você concluiria por volta do ${p.projectedFinalPeriod}º período, dentro do prazo mínimo do curso (${p.minPeriods}).`,
      evidence: [...base, caveat],
    };
  return null;
};

export const manyLocks: Rule = ({ history }) => {
  const locked = history.disciplines.filter((d) => d.status === "locked");
  if (locked.length < P.manyLocks) return null;
  return {
    id: "many-locks",
    kind: "organization",
    priority: "medium",
    title: "Trancamentos frequentes",
    message:
      `Você trancou ${pl(locked.length, "disciplina", "disciplinas")}. Trancar evita a reprovação, mas atrasa a integralização; ` +
      "se acontece com frequência, pode ser sinal de matrícula acima do que cabe na sua rotina.",
    evidence: locked.map((d) => `${label(nameOf(d), codeOf(d))}${termOf(d) ? ` em ${termOf(d)}` : ""}: trancada.`),
  };
};

export const strengths: Rule = ({ indicators }) => {
  const top = indicators.best.filter((b) => b.grade >= P.strengthGrade);
  if (top.length === 0) return null;
  return {
    id: "strengths",
    kind: "strength",
    priority: "low",
    title: "Seus pontos fortes",
    message: `Suas melhores notas foram em ${joinList(top.map((b) => b.name))}. Esses temas podem orientar a escolha de optativas, monitorias ou projetos.`,
    evidence: top.map(
      (b) =>
        `${label(b.name, b.code === "—" ? null : b.code)}: nota ${dec(b.grade, 1)}${b.term ? ` em ${b.term}` : ""}.`,
    ),
  };
};

export const noFailures: Rule = ({ indicators: { counts, approvalRate } }) =>
  counts.failed === 0 && counts.attempts >= P.minAttemptsNoFailures && approvalRate.status === "found"
    ? {
        id: "no-failures",
        kind: "strength",
        priority: "low",
        title: "Nenhuma reprovação",
        message: `Todas as ${counts.attempts} disciplinas com resultado final foram aprovadas. Continue assim.`,
        evidence: [
          `${pl(counts.approved, "aprovação", "aprovações")} em ${pl(counts.attempts, "disciplina com resultado final", "disciplinas com resultado final")} (${pct(approvalRate.value.value)}).`,
        ],
      }
    : null;

/** Ordem de avaliação (a ordenação final é por prioridade e tipo). */
export const RULES: readonly Rule[] = [
  unresolvedFailures,
  attendanceFailures,
  trendDown,
  pace,
  retakeInProgress,
  significantDrops,
  recentVersusCra,
  manyLocks,
  trendUp,
  strengths,
  noFailures,
];

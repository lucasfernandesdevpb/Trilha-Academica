/**
 * Etapas do processamento, na ordem em que acontecem:
 *   Arquivo recebido → extração → validação do histórico → leitura dos dados → análise → dashboard
 *
 * Esta lista é a fonte única de verdade para a UI de progresso.
 */
export const PIPELINE_STAGES = [
  { id: "upload", label: "Recebendo o arquivo", description: "Conferindo tipo, tamanho e integridade" },
  { id: "extraction", label: "Lendo o PDF", description: "O texto é extraído aqui mesmo, no seu navegador" },
  { id: "validation", label: "Conferindo o documento", description: "É um histórico do SIGAA? Está completo?" },
  {
    id: "parsing",
    label: "Organizando os dados acadêmicos",
    description: "Componentes curriculares, notas, situações e períodos",
  },
  {
    id: "analysis",
    label: "Preparando a leitura do percurso",
    description: "Indicadores, nota de desempenho e observações",
  },
] as const;

export type StageId = (typeof PIPELINE_STAGES)[number]["id"];

export type StageStatus =
  | "pending" // ainda não começou
  | "running" // em execução
  | "done" // concluída
  | "error" // falhou (interrompe o pipeline)
  | "skipped" // não executada por causa de falha anterior
  | "unavailable"; // ainda não implementada nesta versão

export type StageStatusMap = Record<StageId, StageStatus>;

export const initialStageStatuses = (): StageStatusMap =>
  Object.fromEntries(PIPELINE_STAGES.map((s) => [s.id, "pending"])) as StageStatusMap;

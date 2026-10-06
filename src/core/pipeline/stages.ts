/**
 * Etapas do processamento, na ordem em que acontecem:
 *   Arquivo recebido → extração → validação do histórico → leitura dos dados → análise → dashboard
 *
 * Esta lista é a fonte única de verdade para a UI de progresso.
 */
export const PIPELINE_STAGES = [
  { id: "upload", label: "Arquivo recebido", description: "Conferindo tipo, tamanho e integridade do arquivo" },
  { id: "extraction", label: "Extração do texto", description: "Lendo o conteúdo do PDF no seu navegador" },
  { id: "validation", label: "Validação do histórico", description: "Verificando se é um histórico completo do SIGAA" },
  { id: "parsing", label: "Leitura dos dados acadêmicos", description: "Identificando disciplinas, notas e períodos" },
  { id: "analysis", label: "Análise do desempenho", description: "Calculando indicadores e recomendações" },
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

import { UPLOAD_LIMITS } from "../upload/constants";
import type { ErrorCode } from "./app-error";

export interface UserMessage {
  readonly title: string;
  readonly description: string;
}

const MAX_MB = Math.round(UPLOAD_LIMITS.maxBytes / (1024 * 1024));

/** Mensagens claras e acionáveis, em português, para cada código de erro. */
export const USER_MESSAGES: Record<ErrorCode, UserMessage> = {
  FILE_MISSING: {
    title: "Nenhum arquivo selecionado",
    description: "Selecione o PDF do seu histórico acadêmico para continuar.",
  },
  FILE_EMPTY: {
    title: "O arquivo está vazio",
    description: "O arquivo enviado não tem conteúdo. Baixe novamente o histórico no SIGAA e tente outra vez.",
  },
  FILE_TOO_LARGE: {
    title: "Arquivo muito grande",
    description: `O limite é de ${MAX_MB} MB. Históricos do SIGAA costumam ter bem menos que isso — verifique se enviou o arquivo certo.`,
  },
  FILE_WRONG_TYPE: {
    title: "Formato não suportado",
    description: "No momento aceitamos apenas arquivos PDF. Exporte o histórico do SIGAA em PDF e envie novamente.",
  },
  FILE_NOT_PDF: {
    title: "Este arquivo não é um PDF válido",
    description:
      "O arquivo tem extensão .pdf, mas o conteúdo não é de um PDF. Ele pode estar corrompido — baixe o histórico novamente no SIGAA.",
  },
  FILE_READ_FAILED: {
    title: "Não foi possível ler o arquivo",
    description: "Houve um problema ao abrir o arquivo no seu navegador. Tente selecioná-lo novamente.",
  },
  FILE_MULTIPLE: {
    title: "Envie apenas um arquivo",
    description: "Selecione somente o PDF do seu histórico acadêmico.",
  },
  PDF_CORRUPTED: {
    title: "O PDF parece estar corrompido",
    description: "Não conseguimos abrir este PDF. Baixe o histórico novamente no SIGAA e tente outra vez.",
  },
  PDF_ENCRYPTED: {
    title: "O PDF está protegido por senha",
    description: "Envie uma versão do histórico sem senha, exatamente como baixada do SIGAA.",
  },
  PDF_NO_TEXT: {
    title: "O PDF não contém texto legível",
    description:
      "Parece ser uma imagem digitalizada. Envie o histórico original gerado pelo SIGAA (não uma foto ou digitalização).",
  },
  HISTORY_UNRECOGNIZED: {
    title: "Não reconhecemos este documento",
    description:
      "Não conseguimos identificar os dados acadêmicos deste arquivo. Verifique se você enviou o histórico completo do SIGAA.",
  },
  HISTORY_INCOMPLETE: {
    title: "Histórico incompleto",
    description: "Encontramos apenas parte das informações. Verifique se o PDF contém todas as páginas do histórico.",
  },
  STAGE_UNAVAILABLE: {
    title: "Etapa ainda não disponível",
    description: "Esta parte da análise ainda está em desenvolvimento.",
  },
  PROCESSING_ABORTED: {
    title: "Processamento cancelado",
    description: "Você cancelou a análise. Envie o arquivo novamente quando quiser.",
  },
  UNEXPECTED: {
    title: "Algo deu errado",
    description: "Ocorreu um erro inesperado durante a análise. Tente novamente em instantes.",
  },
};

export const getUserMessage = (code: ErrorCode): UserMessage => USER_MESSAGES[code];

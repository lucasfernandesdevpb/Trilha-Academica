import { EXTRACTION_LIMITS } from "../extraction/limits";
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
  PDF_READER_FAILED: {
    title: "Não conseguimos ler o PDF neste navegador",
    description:
      "O leitor de PDF falhou neste navegador — não é um problema do seu histórico. Tente novamente; se continuar, use uma versão atualizada do Chrome, Edge ou Firefox.",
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
  PDF_TOO_MANY_PAGES: {
    title: "O PDF tem páginas demais",
    description: `Um histórico do SIGAA costuma ter poucas páginas (aceitamos até ${EXTRACTION_LIMITS.maxPages}). Verifique se você enviou o arquivo certo.`,
  },
  PDF_TIMEOUT: {
    title: "A leitura demorou demais",
    description:
      "Não conseguimos ler o PDF a tempo. Tente novamente; se persistir, baixe o histórico de novo no SIGAA.",
  },
  HISTORY_UNRECOGNIZED: {
    title: "Não reconhecemos este documento",
    description:
      "Não conseguimos identificar os dados acadêmicos deste arquivo. Verifique se você enviou o histórico completo do SIGAA.",
  },
  HISTORY_INCOMPLETE: {
    title: "Histórico incompleto",
    description:
      "O documento indica mais páginas do que as presentes no arquivo. Envie o PDF completo, exatamente como emitido pelo SIGAA.",
  },
  HISTORY_OTHER_SYSTEM: {
    title: "Histórico de outro sistema acadêmico",
    description:
      "Este arquivo parece ser um histórico acadêmico, mas não foi emitido pelo SIGAA. No momento, analisamos apenas históricos do SIGAA.",
  },
  HISTORY_PARSE_FAILED: {
    title: "Não conseguimos ler as disciplinas",
    description:
      "Reconhecemos o histórico do SIGAA, mas não encontramos a tabela de disciplinas. Verifique se o PDF é o histórico completo, sem edições.",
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

import { Cpu, EyeOff, FileX2, Printer, RefreshCw, ScanSearch, ScrollText, ServerOff } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Como o seu histórico acadêmico é tratado.",
};

const ITEMS = [
  {
    icon: Cpu,
    title: "Processamento no seu navegador",
    text: "A leitura e a análise do PDF acontecem no seu próprio dispositivo. O arquivo não é enviado para nossos servidores.",
  },
  {
    icon: ServerOff,
    title: "Nada é armazenado",
    text: "Não guardamos o arquivo nem os dados extraídos — nem em servidor, nem em cookies ou armazenamento do navegador.",
  },
  {
    icon: RefreshCw,
    title: "A análise some ao recarregar",
    text: "Os resultados ficam apenas na memória desta aba. Ao recarregar ou fechar a página, eles são descartados.",
  },
  {
    icon: Printer,
    title: "Imprimir ou salvar em PDF",
    text: "Se você quiser guardar a análise, o botão “Imprimir ou salvar PDF” usa a impressão do seu próprio navegador: o arquivo é gerado no seu dispositivo e nada é enviado. O arquivo inclui seu nome e matrícula (seção Dados lidos) — guarde-o com o mesmo cuidado que o histórico.",
  },
  {
    icon: ScanSearch,
    title: "Lemos só o necessário",
    text: "Do seu histórico aproveitamos os dados acadêmicos (curso, disciplinas, notas, situações, CRA). Nome e matrícula aparecem apenas para você conferir a leitura. CPF, filiação, data e local de nascimento não são interpretados, guardados nem exibidos — o texto completo do PDF existe só na memória da aba, durante a leitura.",
  },
  {
    icon: EyeOff,
    title: "Registros sem dados pessoais",
    text: "Registros técnicos (para corrigir erros) contêm apenas códigos de erro e tempos de processamento — nunca nome, matrícula, notas ou o conteúdo do histórico.",
  },
  {
    icon: FileX2,
    title: "Sem inteligência artificial externa",
    text: "Esta versão não envia seu histórico para serviços de IA. Se um recurso assim for criado no futuro, ele será opcional e pedirá seu consentimento explícito.",
  },
  {
    icon: ScrollText,
    title: "Ferramenta independente",
    text: "Este aplicativo não tem vínculo oficial com o SIGAA nem com instituições de ensino. Os índices oficiais são sempre os do seu histórico.",
  },
] as const;

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-text">Privacidade e seus dados</h1>
      <p className="mt-3 text-text-muted text-pretty">
        Seu histórico acadêmico contém informações pessoais. Por isso, o aplicativo foi projetado para precisar do
        mínimo possível delas.
      </p>
      <ul className="mt-8 flex flex-col gap-4">
        {ITEMS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
              <Icon aria-hidden className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold text-text">{title}</h2>
              <p className="mt-1 text-sm text-text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

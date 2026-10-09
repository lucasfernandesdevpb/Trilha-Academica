import { ChevronDown, CircleHelp } from "lucide-react";

const STEPS = [
  "Entre no SIGAA da sua instituição (na UFPB, sigaa.ufpb.br) e abra o Portal do Discente.",
  "No menu, vá em Ensino → Emitir Histórico.",
  "Salve o PDF que o sistema gerar — sem editar nem digitalizar — e envie aqui.",
] as const;

/** Ajuda recolhível: como obter o histórico no SIGAA. Usa <details> nativo (acessível sem JS). */
export function HowToDownload() {
  return (
    <details className="group border-t border-border text-[0.95rem]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2 font-semibold text-text marker:hidden hover:text-primary [&::-webkit-details-marker]:hidden">
        <CircleHelp aria-hidden className="size-4 shrink-0 text-primary" />
        Como baixar meu histórico no SIGAA?
        <ChevronDown
          aria-hidden
          className="ml-auto size-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <ol className="flex list-decimal flex-col gap-1.5 pb-2 pl-6 text-text-muted">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </details>
  );
}

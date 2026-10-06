import { ChevronDown, CircleHelp } from "lucide-react";

const STEPS = [
  "Entre no SIGAA da sua instituição e abra o Portal do Discente.",
  "No menu, acesse Ensino → Emitir Histórico.",
  "Salve o PDF gerado, sem editar nem digitalizar, e envie aqui.",
] as const;

/** Ajuda recolhível: como obter o histórico no SIGAA. Usa <details> nativo (acessível sem JS). */
export function HowToDownload() {
  return (
    <details className="group rounded-xl border border-border bg-surface-muted/50 text-sm">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 font-medium text-text marker:hidden hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
        <CircleHelp aria-hidden className="size-4 shrink-0 text-primary" />
        Como baixar meu histórico no SIGAA?
        <ChevronDown
          aria-hidden
          className="ml-auto size-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <ol className="flex list-decimal flex-col gap-1.5 px-3 pb-3 pl-9 text-text-muted">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </details>
  );
}

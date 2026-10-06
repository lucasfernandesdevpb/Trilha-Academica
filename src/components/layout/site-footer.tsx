import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { APP_NAME } from "./nav-links";

export function SiteFooter() {
  return (
    <footer className="print:hidden mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="flex items-start gap-2 sm:max-w-md">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <span>
            Seu histórico é processado no seu navegador e não é armazenado.{" "}
            <Link
              href="/privacidade"
              className="font-medium text-primary underline underline-offset-4 hover:no-underline"
            >
              Saiba mais
            </Link>
          </span>
        </p>
        <p className="sm:max-w-md sm:text-right">
          {APP_NAME} é uma ferramenta independente, sem vínculo oficial com o SIGAA ou com instituições de ensino.
        </p>
      </div>
    </footer>
  );
}

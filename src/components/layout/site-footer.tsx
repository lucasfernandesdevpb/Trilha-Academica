import Link from "next/link";
import { RioTintoLandscape } from "@/components/brand/landscape";
import { APP_NAME, AUTHOR } from "./nav-links";

const linkClass = "text-text underline decoration-border-strong underline-offset-4 hover:decoration-primary";

export function SiteFooter() {
  return (
    <footer className="print:hidden mt-auto border-t border-border-strong bg-bg">
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <RioTintoLandscape className="mx-auto max-w-3xl opacity-80" />
      </div>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-8 pt-6 text-[0.95rem] text-text-muted sm:grid-cols-2 sm:px-6">
        <div>
          <p className="font-serif text-lg text-text">{APP_NAME}</p>
          <p className="mt-1">
            Feito por {AUTHOR.name}, {AUTHOR.affiliation}, em {AUTHOR.place}.{" "}
            <Link href="/sobre" className={linkClass}>
              Sobre o projeto
            </Link>
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:text-right">
          <p>
            O seu histórico é lido no próprio navegador e não fica guardado em lugar nenhum.{" "}
            <Link href="/privacidade" className={linkClass}>
              Como cuidamos dos dados
            </Link>
          </p>
          <p className="text-sm">
            Ferramenta independente, sem vínculo oficial com a UFPB nem com o SIGAA. Os índices oficiais são sempre os
            do seu histórico.
          </p>
        </div>
      </div>
    </footer>
  );
}

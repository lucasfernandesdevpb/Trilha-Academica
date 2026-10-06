"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { logEvent } from "@/core/logging/logger";

/** Rede de segurança: qualquer erro de renderização cai aqui em vez de quebrar a aplicação. */
export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    logEvent("error", "ui.render_error", { digest: error.digest ?? "none" });
  }, [error]);

  return (
    <EmptyState
      headingLevel="h1"
      icon={TriangleAlert}
      title="Algo deu errado"
      description="Ocorreu um erro inesperado ao exibir esta página. Seus dados não foram enviados a lugar nenhum."
      action={<Button onClick={reset}>Tentar novamente</Button>}
    />
  );
}

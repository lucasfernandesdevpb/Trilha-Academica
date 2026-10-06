import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <EmptyState
      headingLevel="h1"
      icon={Compass}
      title="Página não encontrada"
      description="O endereço que você acessou não existe ou foi movido."
      action={<ButtonLink href="/">Voltar ao início</ButtonLink>}
    />
  );
}

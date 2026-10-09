import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <EmptyState
      headingLevel="h1"
      icon={Compass}
      title="Esta página não existe"
      description="O endereço pode ter sido digitado errado ou a página mudou de lugar. Volte ao início e recomece por lá."
      action={<ButtonLink href="/">Voltar ao início</ButtonLink>}
    />
  );
}

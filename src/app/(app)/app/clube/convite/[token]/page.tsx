import type { Metadata } from "next";
import { ActionButton } from "@/features/club/components";
import { acceptInviteAction } from "@/features/club/actions";
import { requireActiveAccess } from "@/server/authorization/guards";
import { previewInvite } from "@/server/services/club";

export const metadata: Metadata = { title: "Convite", robots: { index: false, follow: false } };

export default async function Convite({ params }: PageProps<"/app/clube/convite/[token]">) {
  const { token } = await params;
  await requireActiveAccess(); // só quem tem acesso ativo aceita (PRD §15.1)
  const group = await previewInvite(token);
  if (!group) {
    return (
      <div className="mx-auto max-w-md space-y-2 py-12 text-center">
        <h1 className="text-2xl font-bold">Convite indisponível</h1>
        <p className="text-muted-foreground">Este convite foi revogado, expirou ou o grupo não está mais ativo.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md space-y-4 py-12 text-center">
      <p className="text-sm text-muted-foreground">Você foi convidado para o grupo</p>
      <h1 className="text-2xl font-bold">{group.name}</h1>
      {group.description && <p className="text-muted-foreground">{group.description}</p>}
      <p className="text-xs text-muted-foreground">No grupo, os participantes veem seu nome, suas sugestões e, depois que você registrar que assistiu ao escolhido, sua nota para ele.</p>
      <div className="flex justify-center gap-4">
        <ActionButton action={acceptInviteAction.bind(null, token)} success="Você entrou no grupo">Entrar no grupo</ActionButton>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { GroupForm } from "@/features/club/components";
import { requireActiveAccess } from "@/server/authorization/guards";
import { listMyGroups } from "@/server/services/club";

export const metadata: Metadata = { title: "Clube do Filme" };

const ROUND = { SUGGESTIONS_OPEN: "Sugestões abertas", VOTING_OPEN: "Votação aberta" } as Record<string, string>;

export default async function Clube() {
  const user = await requireActiveAccess();
  const groups = await listMyGroups(user.id);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title="Clube do Filme" description="Grupos privados para escolher, por votação, o próximo filme ou série a ver junto." />
      {groups.length === 0 ? (
        <EmptyState title="Você ainda não está em nenhum grupo" text="Crie um grupo abaixo ou abra um link de convite que alguém te enviou." />
      ) : (
        <ul className="space-y-2">
          {groups.map((g) => (
            <li key={g.id}>
              <Link href={`/app/clube/${g.id}`} className="block rounded-xl border border-subtle bg-surface p-4 hover:bg-elevated">
                <span className="font-semibold">{g.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {[`${g._count.members} ${g._count.members === 1 ? "participante" : "participantes"}`, ROUND[g.rounds[0]?.status ?? ""]].filter(Boolean).join(" · ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <section className="space-y-3 rounded-xl border border-subtle bg-surface p-5">
        <h2 className="font-semibold">Criar grupo</h2>
        <GroupForm />
      </section>
    </div>
  );
}

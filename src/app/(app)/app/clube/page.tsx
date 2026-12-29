import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { RefreshOnVisit } from "@/components/layout/refresh-on-visit";
import { ExpandLink, ExpandTarget } from "@/components/media/expand";
import { Avatars } from "@/features/club/avatars";
import { CreateGroupButton } from "@/features/club/components";
import { cn } from "@/lib/utils";
import { requireActiveAccess } from "@/server/authorization/guards";
import { listMyGroups } from "@/server/services/club";

export const metadata: Metadata = { title: "Clube do Filme" };

const ROUND: Record<string, { label: string }> = {
  SUGGESTIONS_OPEN: { label: "Sugestões abertas" },
  VOTING_OPEN: { label: "Votação aberta" },
};

export default async function Clube() {
  "use cache: private";
  cacheLife("app");
  const user = await requireActiveAccess();
  const groups = await listMyGroups(user.id);
  return (
    <div className="mx-auto max-w-2xl">
      <RefreshOnVisit />
      <PageHeader title="Clube do Filme" description="Escolham juntos, por votação, o próximo filme ou série da turma.">
        {groups.length > 0 && <CreateGroupButton variant="outline" />}
      </PageHeader>
      {groups.length === 0 ? (
        <EmptyState art="sala" title="Ninguém na sala ainda" text="Crie um grupo com a família ou os amigos, ou abra um link de convite que alguém te mandou.">
          <CreateGroupButton />
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {groups.map((g) => {
            const round = ROUND[g.rounds[0]?.status ?? ""];
            return (
              <li key={g.id}>
                <ExpandTarget id={g.id}>
                  <ExpandLink
                    id={g.id}
                    title={g.name}
                    href={`/app/clube/${g.id}`}
                    className="flex h-full flex-col justify-between gap-6 rounded-xl glass-tile p-4 transition-colors hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="t-title text-2xl">{g.name}</span>
                    <span className="flex items-center justify-between gap-4">
                      <Avatars names={g.members.map((m) => m.user.name)} max={4} />
                      <span className={cn("flex items-center gap-2 text-xs", round ? "text-watched" : "text-muted-foreground")}>
                        {round && <span aria-hidden className="size-1.5 rounded-full bg-watched" />}
                        {round?.label ?? `${g._count.members} ${g._count.members === 1 ? "pessoa" : "pessoas"}`}
                      </span>
                    </span>
                  </ExpandLink>
                </ExpandTarget>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

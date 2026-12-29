import { Check } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/layout/page-header";
import { RefreshOnVisit } from "@/components/layout/refresh-on-visit";
import { ExpandLink, ExpandTarget } from "@/components/media/expand";
import { Poster } from "@/components/media/poster";
import { PersonalRating } from "@/components/rating/stars";
import * as a from "@/features/club/actions";
import { Avatars } from "@/features/club/avatars";
import { ActionButton, GroupMenu, PickWatchedButton, SuggestButton, SuggestionGrid } from "@/features/club/components";
import { MAX_ACTIVE_SUGGESTIONS } from "@/lib/domain/club";
import { UserError } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { requireActiveAccess } from "@/server/authorization/guards";
import { getGroupView, type RoundView } from "@/server/services/club";

export const metadata: Metadata = { title: "Clube do Filme" };

const titleHref = (m: { mediaType: string; tmdbId: number }) => `/app/titulo/${m.mediaType === "MOVIE" ? "movie" : "tv"}/${m.tmdbId}`;
const fmt = (d: Date | null) => d?.toLocaleDateString("pt-BR") ?? "";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function Grupo({ params }: PageProps<"/app/clube/[groupId]">) {
  "use cache: private";
  cacheLife("app");
  const { groupId } = await params;
  const user = await requireActiveAccess();
  const v = await getGroupView(user.id, groupId).catch((e) => {
    if (e instanceof UserError) notFound(); // não membro não vê nem a existência do grupo
    throw e;
  });
  const { group, isOwner, current, pendingTie } = v;
  const lastPick = v.history.find((r) => r.pick);
  const past = v.history.filter((r) => r !== lastPick);

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <RefreshOnVisit />
      <ExpandTarget>
        <header className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <h1 className="text-4xl font-extrabold">{group.name}</h1>
              {group.description && <p className="text-sm text-muted-foreground">{group.description}</p>}
            </div>
            <GroupMenu
              groupId={group.id}
              isOwner={isOwner}
              members={v.members}
              invites={v.invites.map((i) => ({ id: i.id, label: `Criado em ${fmt(i.createdAt)} · ${i.expiresAt ? `expira em ${fmt(i.expiresAt)}` : "sem prazo"}` }))}
              initial={{ name: group.name, description: group.description }}
            />
          </div>
          <div className="flex items-center gap-4">
            <Avatars names={v.members.map((m) => (m.me ? "Você" : m.name))} />
            <span className="text-sm text-muted-foreground">{plural(v.members.length, "pessoa na sala", "pessoas na sala")}</span>
          </div>
        </header>
      </ExpandTarget>

      {pendingTie && !current && (
        <section aria-labelledby="empate" className="space-y-4">
          <h2 id="empate" className="text-2xl font-extrabold">Deu empate!</h2>
          <TiedPosters round={pendingTie} />
          {isOwner ? (
            <div className="flex flex-wrap gap-2">
              <ActionButton action={a.resolveTieAction.bind(null, group.id, pendingTie.id, { method: "runoff" })} success="Nova votação aberta">
                Votar de novo só entre eles
              </ActionButton>
              {pendingTie.suggestions
                .filter((s) => pendingTie.tie!.tiedSuggestionIds.includes(s.id))
                .map((s) => (
                  <ActionButton
                    key={s.id}
                    variant="outline"
                    confirm={`Escolher “${s.media.title}” como o filme do grupo? A decisão fica no histórico.`}
                    action={a.resolveTieAction.bind(null, group.id, pendingTie.id, { method: "manual", suggestionId: s.id })}
                    success="Escolhido"
                  >
                    Escolher {s.media.title}
                  </ActionButton>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Quem administra o grupo vai decidir o desempate.</p>
          )}
        </section>
      )}

      {current ? (
        <CurrentRound groupId={group.id} round={current} isOwner={isOwner} />
      ) : (
        !pendingTie &&
        !lastPick && (
          <EmptyState art="pipoca" title="Nenhuma sessão marcada" text="Abram uma rodada: cada pessoa sugere até três títulos e depois o grupo vota no próximo.">
            {isOwner && <ActionButton action={a.openRoundAction.bind(null, group.id)} success="Rodada aberta">Abrir sugestões</ActionButton>}
          </EmptyState>
        )
      )}

      {lastPick?.pick && <Pick groupId={group.id} round={lastPick} canOpen={isOwner && !current && !pendingTie} />}

      {past.length > 0 && (
        <section aria-labelledby="historico" className="space-y-4">
          <h2 id="historico" className="t-label">Sessões anteriores</h2>
          <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {past.map((r) => (
              <li key={r.id} className="w-24 shrink-0 snap-start space-y-2">
                {r.pick ? (
                  <ExpandLink id={r.id} href={titleHref(r.pick.media)} title={r.pick.media.title} posterPath={r.pick.media.posterPath} className="block space-y-2 hover:text-rating">
                    <ExpandTarget id={r.id}>
                      <Poster path={r.pick.media.posterPath} title={r.pick.media.title} sizes="96px" />
                    </ExpandTarget>
                    <span className="line-clamp-2 text-xs font-medium">{r.pick.media.title}</span>
                  </ExpandLink>
                ) : (
                  <>
                    <div className="flex aspect-[2/3] items-center justify-center rounded-sm border border-dashed border-subtle p-2 text-center text-xs text-muted-foreground">
                      {r.tie?.method === "runoff" ? "Empate, votaram de novo" : "Sem escolha"}
                    </div>
                  </>
                )}
                <span className="block text-xs text-muted-foreground tabular-nums">{fmt(r.closedAt ?? r.openedAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function TiedPosters({ round }: { round: RoundView }) {
  return (
    <ul className="grid grid-cols-3 gap-4">
      {round.suggestions
        .filter((s) => round.tie!.tiedSuggestionIds.includes(s.id))
        .map((s) => (
          <li key={s.id} className="space-y-2">
            <Poster path={s.media.posterPath} title={s.media.title} sizes="(min-width: 640px) 200px, 30vw" />
            <span className="line-clamp-2 text-xs font-medium">{s.media.title}</span>
          </li>
        ))}
    </ul>
  );
}

function CurrentRound({ groupId, round, isOwner }: { groupId: string; round: RoundView; isOwner: boolean }) {
  const suggesting = round.status === "SUGGESTIONS_OPEN";
  const mine = round.suggestions.filter((s) => s.mine).length;
  return (
    <section aria-labelledby="rodada" className="space-y-6">
      <div className="space-y-1">
        <p className={cn("t-label", !suggesting && "text-watched")}>{suggesting ? "Sugestões abertas" : "Votação aberta"}{round.isRunoff && " · desempate"}</p>
        <h2 id="rodada" className="text-2xl font-extrabold">{suggesting ? "O que vamos ver?" : "Hora de votar"}</h2>
        <p className="text-sm text-muted-foreground">
          {suggesting
            ? `Cada pessoa sugere até ${MAX_ACTIVE_SUGGESTIONS} títulos.`
            : `Um voto por pessoa, dá para trocar até o fim. ${plural(round.voters, "pessoa já votou", "pessoas já votaram")}.`}
        </p>
      </div>

      {round.suggestions.length === 0 ? (
        <EmptyState art="sala" title="A tela ainda está em branco" text="Ninguém sugeriu nada ainda. Seja a primeira pessoa." />
      ) : (
        <SuggestionGrid
          groupId={groupId}
          voting={!suggesting}
          myVote={round.myVote}
          suggestions={round.suggestions.map((s) => ({ id: s.id, title: s.media.title, posterPath: s.media.posterPath, href: titleHref(s.media), by: s.mine ? "você" : s.by.split(" ")[0], mine: s.mine }))}
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        {suggesting && mine < MAX_ACTIVE_SUGGESTIONS && <SuggestButton groupId={groupId} />}
        {suggesting && mine >= MAX_ACTIVE_SUGGESTIONS && <p className="text-sm text-muted-foreground">Você já tem {MAX_ACTIVE_SUGGESTIONS} sugestões. Retire uma para sugerir outra.</p>}
        {isOwner &&
          (suggesting ? (
            <ActionButton variant="outline" action={a.openVotingAction.bind(null, groupId)} disabled={round.suggestions.length === 0} confirm="Abrir a votação? Ninguém mais poderá sugerir nesta rodada." success="Votação aberta">
              Abrir votação
            </ActionButton>
          ) : (
            <ActionButton action={a.closeVotingAction.bind(null, groupId)} confirm="Encerrar a votação agora? Depois disso ninguém vota." success="Votação encerrada">
              Encerrar votação
            </ActionButton>
          ))}
        {isOwner && (
          <ActionButton variant="ghost" action={a.cancelRoundAction.bind(null, groupId)} confirm="Cancelar esta rodada sem escolher nada? Ela vai para o histórico." success="Rodada cancelada">
            Cancelar rodada
          </ActionButton>
        )}
      </div>
    </section>
  );
}

function Pick({ groupId, round, canOpen }: { groupId: string; round: RoundView; canOpen: boolean }) {
  const pick = round.pick!;
  return (
    <section aria-labelledby="escolhido" className="space-y-4">
      <h2 id="escolhido" className="text-2xl font-extrabold">O escolhido</h2>
      <div className="flex gap-4">
        <ExpandTarget id={pick.id}>
          <ExpandLink id={pick.id} href={titleHref(pick.media)} title={pick.media.title} posterPath={pick.media.posterPath} className="w-32 shrink-0 self-start sm:w-40">
            <Poster path={pick.media.posterPath} title={pick.media.title} sizes="160px" />
          </ExpandLink>
        </ExpandTarget>
        <div className="min-w-0 space-y-2">
          <ExpandLink id={pick.id} href={titleHref(pick.media)} title={pick.media.title} posterPath={pick.media.posterPath} className="t-title block text-2xl hover:text-rating">{pick.media.title}</ExpandLink>
          <p className="text-xs text-muted-foreground">Sugerido por {pick.by.split(" ")[0]} · escolhido em {fmt(round.closedAt)}</p>
          {pick.media.overview && <p className="line-clamp-3 text-sm text-muted-foreground">{pick.media.overview}</p>}
          <div className="pt-1">
            <PickWatchedButton groupId={groupId} pickId={pick.id} watched={pick.iWatched} />
          </div>
        </div>
      </div>
      {pick.watchers.length > 0 && (
        <ul className="space-y-1 text-sm">
          {pick.watchers.map((w, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-2">
              <span>{w.name.split(" ")[0]} viu</span>
              <PersonalRating halfSteps={w.ratingHalfSteps} emptyLabel="sem nota" />
            </li>
          ))}
        </ul>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Como foi a votação</summary>
        <ul className="space-y-1 pt-2">
          {round.suggestions.map((s) => (
            <li key={s.id} className="flex justify-between gap-2">
              <span>
                {s.id === pick.id && <Check aria-label="Escolhido" className="mr-1 inline size-4 text-watched" />}
                {s.media.title}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{plural(s.votes ?? 0, "voto", "votos")}</span>
            </li>
          ))}
        </ul>
      </details>
      <p className="text-xs text-muted-foreground">Ao marcar, o grupo vê sua nota deste título. Comentários continuam privados.</p>
      {canOpen && (
        <ActionButton variant="outline" action={a.openRoundAction.bind(null, groupId)} success="Rodada aberta">
          Escolher o próximo
        </ActionButton>
      )}
    </section>
  );
}

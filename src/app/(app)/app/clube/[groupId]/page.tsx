import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/layout/page-header";
import { Poster } from "@/components/media/poster";
import { PersonalRating } from "@/components/rating/stars";
import * as a from "@/features/club/actions";
import { Avatars } from "@/features/club/avatars";
import { ActionButton, GroupMenu, SuggestButton } from "@/features/club/components";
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
      <header className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <h1 className="text-4xl font-extrabold sm:text-5xl">{group.name}</h1>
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
        <div className="flex items-center gap-3">
          <Avatars names={v.members.map((m) => (m.me ? "Você" : m.name))} />
          <span className="text-sm text-muted-foreground">{plural(v.members.length, "pessoa na sala", "pessoas na sala")}</span>
        </div>
      </header>

      {pendingTie && !current && (
        <section aria-labelledby="empate" className="space-y-3">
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
        <section aria-labelledby="historico" className="space-y-3">
          <h2 id="historico" className="t-label">Sessões anteriores</h2>
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {past.map((r) => (
              <li key={r.id} className="w-24 shrink-0 snap-start space-y-1.5">
                {r.pick ? (
                  <Link href={titleHref(r.pick.media)} className="block space-y-1.5 hover:text-rating">
                    <Poster path={r.pick.media.posterPath} title={r.pick.media.title} sizes="96px" />
                    <span className="line-clamp-2 text-xs font-medium">{r.pick.media.title}</span>
                  </Link>
                ) : (
                  <>
                    <div className="flex aspect-[2/3] items-center justify-center rounded-sm border border-dashed border-subtle p-2 text-center text-xs text-muted-foreground">
                      {r.tie?.method === "runoff" ? "Empate, votaram de novo" : "Sem escolha"}
                    </div>
                  </>
                )}
                <span className="block text-[11px] text-muted-foreground tabular-nums">{fmt(r.closedAt ?? r.openedAt)}</span>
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
    <ul className="grid grid-cols-3 gap-3">
      {round.suggestions
        .filter((s) => round.tie!.tiedSuggestionIds.includes(s.id))
        .map((s) => (
          <li key={s.id} className="space-y-1.5">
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
    <section aria-labelledby="rodada" className="space-y-5">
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
        <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4">
          {round.suggestions.map((s) => {
            const voted = round.myVote === s.id;
            return (
              <li key={s.id} className="flex flex-col gap-1.5">
                <Link href={titleHref(s.media)} className={cn("block rounded-sm", voted && "ring-2 ring-watched ring-offset-2 ring-offset-background")}>
                  <Poster path={s.media.posterPath} title={s.media.title} sizes="(min-width: 640px) 160px, 30vw" />
                </Link>
                <span className="line-clamp-2 text-xs font-medium">{s.media.title}</span>
                <span className="text-[11px] text-muted-foreground">por {s.mine ? "você" : s.by.split(" ")[0]}</span>
                {suggesting && s.mine && (
                  <ActionButton size="sm" variant="ghost" className="-ml-2 self-start" action={a.withdrawSuggestionAction.bind(null, groupId, s.id)} success="Sugestão retirada">
                    Retirar
                  </ActionButton>
                )}
                {!suggesting && (
                  <ActionButton
                    size="sm"
                    variant="outline"
                    aria-pressed={voted}
                    disabled={voted}
                    className={cn("w-full", voted && "border-watched bg-watched text-background disabled:opacity-100")}
                    action={a.voteAction.bind(null, groupId, s.id)}
                    success="Voto registrado"
                  >
                    {voted ? <><Check aria-hidden /> Seu voto</> : "Votar"}
                  </ActionButton>
                )}
              </li>
            );
          })}
        </ul>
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
      <p id="escolhido" className="t-label text-rating">O escolhido</p>
      <div className="flex gap-4">
        <Link href={titleHref(pick.media)} className="w-32 shrink-0 sm:w-40">
          <Poster path={pick.media.posterPath} title={pick.media.title} sizes="160px" />
        </Link>
        <div className="min-w-0 space-y-2">
          <Link href={titleHref(pick.media)} className="t-title block text-2xl hover:text-rating">{pick.media.title}</Link>
          <p className="text-xs text-muted-foreground">Sugerido por {pick.by.split(" ")[0]} · escolhido em {fmt(round.closedAt)}</p>
          {pick.media.overview && <p className="line-clamp-3 text-sm text-muted-foreground">{pick.media.overview}</p>}
          <div className="pt-1">
            {pick.iWatched ? (
              <ActionButton size="sm" variant="outline" className="border-watched bg-watched text-background hover:bg-watched/85" action={a.pickWatchedAction.bind(null, groupId, pick.id, false)} success="Registro desfeito">
                <Check aria-hidden /> Você já viu
              </ActionButton>
            ) : (
              <ActionButton size="sm" variant="outline" action={a.pickWatchedAction.bind(null, groupId, pick.id, true)} success="Registrado">
                Marcar que já vi
              </ActionButton>
            )}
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
              <span className="shrink-0 text-muted-foreground tabular-nums">{plural(s.votes ?? 0, "voto", "votos")}</span>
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

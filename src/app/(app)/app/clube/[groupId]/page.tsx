import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Poster } from "@/components/media/poster";
import { PersonalRating } from "@/components/rating/stars";
import { Badge } from "@/components/ui/badge";
import * as a from "@/features/club/actions";
import { ActionButton, EditGroupButton, InviteCreator, SuggestPicker } from "@/features/club/components";
import { MAX_ACTIVE_SUGGESTIONS } from "@/lib/domain/club";
import { UserError } from "@/lib/errors";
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

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title={group.name} description={group.description ?? undefined}>
        {isOwner && <EditGroupButton groupId={group.id} initial={{ name: group.name, description: group.description }} />}
      </PageHeader>

      <section aria-labelledby="rodada" className="space-y-4 rounded-xl border border-subtle bg-surface p-5">
        <h2 id="rodada" className="font-semibold">
          Rodada atual {current?.isRunoff && <Badge variant="outline">Desempate</Badge>}
        </h2>

        {pendingTie && !current && (
          <div className="space-y-3 rounded-lg border border-rating/40 bg-rating/10 p-3 text-sm">
            <p>A votação terminou empatada entre: {pendingTie.suggestions.filter((s) => pendingTie.tie!.tiedSuggestionIds.includes(s.id)).map((s) => s.media.title).join(", ")}.</p>
            {isOwner ? (
              <div className="flex flex-wrap gap-2">
                <ActionButton size="sm" action={a.resolveTieAction.bind(null, group.id, pendingTie.id, { method: "runoff" })} success="Nova votação aberta">
                  Nova votação só com os empatados
                </ActionButton>
                {pendingTie.suggestions
                  .filter((s) => pendingTie.tie!.tiedSuggestionIds.includes(s.id))
                  .map((s) => (
                    <ActionButton
                      key={s.id}
                      size="sm"
                      variant="outline"
                      confirm={`Escolher “${s.media.title}” como conteúdo do grupo? A decisão fica no histórico.`}
                      action={a.resolveTieAction.bind(null, group.id, pendingTie.id, { method: "manual", suggestionId: s.id })}
                      success="Conteúdo escolhido"
                    >
                      Escolher {s.media.title}
                    </ActionButton>
                  ))}
              </div>
            ) : (
              <p className="text-muted-foreground">Quem administra o grupo vai decidir o desempate.</p>
            )}
          </div>
        )}

        {!current ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Nenhuma rodada aberta.</p>
            {isOwner && !pendingTie && <ActionButton action={a.openRoundAction.bind(null, group.id)} success="Rodada aberta">Abrir rodada de sugestões</ActionButton>}
          </div>
        ) : (
          <CurrentRound groupId={group.id} round={current} isOwner={isOwner} />
        )}
      </section>

      {lastPick?.pick && (
        <section aria-labelledby="escolhido" className="space-y-3">
          <h2 id="escolhido" className="text-lg font-semibold">Conteúdo escolhido</h2>
          <Pick groupId={group.id} round={lastPick} />
        </section>
      )}

      <section aria-labelledby="membros" className="space-y-3 rounded-xl border border-subtle bg-surface p-5">
        <h2 id="membros" className="font-semibold">Participantes</h2>
        <ul className="divide-y divide-subtle rounded-lg border border-subtle">
          {v.members.map((m) => (
            <li key={m.userId} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span>
                {m.name} {m.me && <span className="text-muted-foreground">(você)</span>} {m.role === "OWNER" && <Badge variant="outline">Administra</Badge>}
              </span>
              {isOwner && !m.me && (
                <ActionButton size="sm" variant="ghost" confirm={`Remover ${m.name} do grupo? Sugestões e voto da rodada aberta saem junto.`} action={a.removeMemberAction.bind(null, group.id, m.userId)} success="Participante removido">
                  Remover
                </ActionButton>
              )}
            </li>
          ))}
        </ul>
        {isOwner && (
          <div className="space-y-3 border-t border-subtle pt-4">
            <h3 className="text-sm font-semibold">Convites</h3>
            <InviteCreator groupId={group.id} />
            {v.invites.length > 0 && (
              <ul className="space-y-1 text-sm">
                {v.invites.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Criado em {fmt(i.createdAt)} · {i.expiresAt ? `expira em ${fmt(i.expiresAt)}` : "sem prazo"}</span>
                    <ActionButton size="sm" variant="ghost" action={a.revokeInviteAction.bind(null, group.id, i.id)} success="Convite revogado">Revogar</ActionButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <ActionButton
          size="sm"
          variant="outline"
          confirm={isOwner ? "Sair do grupo? A administração passa para o participante mais antigo (ou o grupo é arquivado, se não houver ninguém)." : "Sair do grupo? Você precisará de um novo convite para voltar."}
          action={a.leaveGroupAction.bind(null, group.id)}
        >
          Sair do grupo
        </ActionButton>
      </section>

      {v.history.length > 0 && (
        <section aria-labelledby="historico" className="space-y-3">
          <h2 id="historico" className="text-lg font-semibold">Histórico</h2>
          {v.history.map((r) => (
            <details key={r.id} className="rounded-xl border border-subtle bg-surface">
              <summary className="cursor-pointer p-4 text-sm">
                <span className="font-medium">{r.pick ? r.pick.media.title : r.tie?.pending ? "Empate" : r.tie?.method === "runoff" ? "Empate → nova votação" : "Rodada encerrada sem escolha"}</span>
                <span className="text-muted-foreground"> · {fmt(r.closedAt ?? r.openedAt)}{r.isRunoff ? " · desempate" : ""}</span>
              </summary>
              <div className="space-y-3 border-t border-subtle p-4 text-sm">
                <Results round={r} />
                {r.tie?.method === "manual" && <p className="text-muted-foreground">Empate resolvido por escolha de quem administra o grupo.</p>}
                {r.pick && <Watchers round={r} />}
              </div>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}

function CurrentRound({ groupId, round, isOwner }: { groupId: string; round: RoundView; isOwner: boolean }) {
  const suggesting = round.status === "SUGGESTIONS_OPEN";
  const mine = round.suggestions.filter((s) => s.mine).length;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {suggesting
          ? `Etapa de sugestões: cada pessoa pode manter até ${MAX_ACTIVE_SUGGESTIONS}.`
          : `Votação aberta: um voto por pessoa, e dá para trocar até o encerramento. ${plural(round.voters, "pessoa votou", "pessoas votaram")}.`}
      </p>
      {round.suggestions.length === 0 ? (
        <p className="text-sm">Ainda não há sugestões.</p>
      ) : (
        <ul className="space-y-2">
          {round.suggestions.map((s) => {
            const voted = round.myVote === s.id;
            return (
              <li key={s.id} className="flex items-center gap-3 rounded-lg border border-subtle p-2">
                <Poster path={s.media.posterPath} title={s.media.title} sizes="40px" className="w-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <Link href={titleHref(s.media)} className="block truncate font-medium hover:underline">{s.media.title}</Link>
                  <span className="text-xs text-muted-foreground">Sugerido por {s.mine ? "você" : s.by}</span>
                </div>
                {suggesting && s.mine && (
                  <ActionButton size="sm" variant="ghost" action={a.withdrawSuggestionAction.bind(null, groupId, s.id)} success="Sugestão retirada">Retirar</ActionButton>
                )}
                {!suggesting && (
                  <ActionButton size="sm" variant={voted ? "default" : "outline"} aria-pressed={voted} disabled={voted} action={a.voteAction.bind(null, groupId, s.id)} success="Voto registrado">
                    {voted ? <><Check aria-hidden /> Seu voto</> : "Votar"}
                  </ActionButton>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {suggesting && (mine < MAX_ACTIVE_SUGGESTIONS ? <SuggestPicker groupId={groupId} /> : <p className="text-sm text-muted-foreground">Você já tem {MAX_ACTIVE_SUGGESTIONS} sugestões. Retire uma para sugerir outra.</p>)}
      {isOwner && (
        <div className="flex flex-wrap gap-2 border-t border-subtle pt-4">
          {suggesting ? (
            <ActionButton action={a.openVotingAction.bind(null, groupId)} disabled={round.suggestions.length === 0} confirm="Abrir a votação? Ninguém mais poderá sugerir nesta rodada." success="Votação aberta">
              Abrir votação
            </ActionButton>
          ) : (
            <ActionButton action={a.closeVotingAction.bind(null, groupId)} confirm="Encerrar a votação agora? Depois disso ninguém vota." success="Votação encerrada">
              Encerrar votação
            </ActionButton>
          )}
          <ActionButton variant="ghost" action={a.cancelRoundAction.bind(null, groupId)} confirm="Cancelar esta rodada sem escolher nada? Ela vai para o histórico." success="Rodada cancelada">
            Cancelar rodada
          </ActionButton>
        </div>
      )}
    </div>
  );
}

function Results({ round }: { round: RoundView }) {
  return (
    <ul className="space-y-1">
      {round.suggestions.map((s) => (
        <li key={s.id} className="flex justify-between gap-2">
          <span>
            {s.id === round.pick?.id && <Check aria-label="Escolhido" className="mr-1 inline size-4 text-watched" />}
            {s.media.title} <span className="text-muted-foreground">· sugerido por {s.mine ? "você" : s.by}</span>
          </span>
          <span className="shrink-0 font-mono">{plural(s.votes ?? 0, "voto", "votos")}</span>
        </li>
      ))}
    </ul>
  );
}

function Watchers({ round }: { round: RoundView }) {
  const pick = round.pick!;
  return pick.watchers.length === 0 ? (
    <p className="text-muted-foreground">Ninguém registrou que assistiu ainda.</p>
  ) : (
    <ul className="space-y-1">
      {pick.watchers.map((w, i) => (
        <li key={i} className="flex flex-wrap items-center justify-between gap-2">
          <span>{w.name} assistiu</span>
          <PersonalRating halfSteps={w.ratingHalfSteps} emptyLabel="Sem avaliação" />
        </li>
      ))}
    </ul>
  );
}

function Pick({ groupId, round }: { groupId: string; round: RoundView }) {
  const pick = round.pick!;
  return (
    <article className="space-y-4 rounded-xl border border-subtle bg-surface p-4">
      <div className="flex gap-4">
        <Poster path={pick.media.posterPath} title={pick.media.title} sizes="112px" className="w-28 shrink-0" />
        <div className="min-w-0 space-y-2">
          <Link href={titleHref(pick.media)} className="text-lg font-semibold hover:underline">{pick.media.title}</Link>
          <p className="text-xs text-muted-foreground">Sugerido por {pick.by} · escolhido em {fmt(round.closedAt)}</p>
          {pick.media.overview && <p className="line-clamp-4 text-sm text-muted-foreground">{pick.media.overview}</p>}
        </div>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Resultado da votação</summary>
        <div className="pt-2"><Results round={round} /></div>
      </details>
      <div className="space-y-2 border-t border-subtle pt-3 text-sm">
        <h3 className="font-semibold">Quem assistiu</h3>
        <Watchers round={round} />
        <p className="text-xs text-muted-foreground">
          Ao registrar, o grupo passa a ver sua nota pessoal deste título (ou a média dos episódios, em séries). Comentários continuam privados.
        </p>
        {pick.iWatched ? (
          <ActionButton size="sm" variant="ghost" action={a.pickWatchedAction.bind(null, groupId, pick.id, false)} success="Registro desfeito">
            Desfazer meu registro
          </ActionButton>
        ) : (
          <ActionButton size="sm" action={a.pickWatchedAction.bind(null, groupId, pick.id, true)} success="Registrado">
            Assisti / Já assisti
          </ActionButton>
        )}
      </div>
    </article>
  );
}

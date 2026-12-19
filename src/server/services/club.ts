import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { releasedRating, suggestionBlock, tally, voteBlock, type RoundStatus } from "@/lib/domain/club";
import { hashShareToken, newShareToken } from "@/lib/domain/top10";
import { UserError } from "@/lib/errors";
import { prisma } from "@/server/db";
import type { MediaKind } from "@/server/integrations/tmdb";
import { ensureMedia } from "@/server/services/library";
import { rateLimit } from "@/server/services/security";
import { personalRating } from "@/server/services/share";

type Tx = Prisma.TransactionClient;
type Tie = { pending?: boolean; method?: "manual" | "runoff"; tiedSuggestionIds: string[]; chosenSuggestionId?: string; childRoundId?: string; at?: string };

const MEDIA = { id: true, tmdbId: true, mediaType: true, title: true, posterPath: true, overview: true, releaseDate: true } as const;
const ACTIVE: RoundStatus[] = ["SUGGESTIONS_OPEN", "VOTING_OPEN"];

/** Toda leitura e mutação passa por aqui: membro ativo de grupo ativo (BR-023, PRD §22.5). */
export async function membership(userId: string, groupId: string) {
  const m = await prisma.clubMember.findFirst({ where: { groupId, userId, leftAt: null, group: { status: "ACTIVE" } }, include: { group: true } });
  if (!m) throw new UserError("Grupo não encontrado.");
  return m;
}

async function ownership(userId: string, groupId: string) {
  const m = await membership(userId, groupId);
  if (m.role !== "OWNER") throw new UserError("Só quem administra o grupo pode fazer isso.");
  return m;
}

/** Trava a linha da rodada até o fim da transação: voto, sugestão e encerramento não se cruzam. */
async function lockActiveRound(tx: Tx, groupId: string) {
  const [row] = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "ClubVotingRound" WHERE "groupId" = ${groupId} AND "status" IN ('SUGGESTIONS_OPEN', 'VOTING_OPEN') FOR UPDATE`;
  if (!row) throw new UserError("Não há rodada aberta neste grupo.");
  return tx.clubVotingRound.findUniqueOrThrow({ where: { id: row.id } });
}

const isUnique = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

// ───────── Grupos ─────────

export async function createGroup(userId: string, data: { name: string; description: string | null }) {
  return prisma.$transaction(async (tx) => {
    const g = await tx.clubGroup.create({ data: { ...data, createdByUserId: userId } });
    await tx.clubMember.create({ data: { groupId: g.id, userId, role: "OWNER" } });
    return g.id;
  });
}

export async function updateGroup(userId: string, groupId: string, data: { name: string; description: string | null }) {
  await ownership(userId, groupId);
  await prisma.clubGroup.update({ where: { id: groupId }, data });
}

export function listMyGroups(userId: string) {
  return prisma.clubGroup.findMany({
    where: { status: "ACTIVE", members: { some: { userId, leftAt: null } } },
    include: {
      _count: { select: { members: { where: { leftAt: null } } } },
      members: { where: { leftAt: null }, select: { user: { select: { name: true } } }, orderBy: { joinedAt: "asc" }, take: 5 },
      rounds: { where: { status: { in: ACTIVE } }, select: { status: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** Sai (ou é removido): retira sugestões e voto da rodada aberta; dono que sai passa a administração adiante. */
async function deactivate(tx: Tx, groupId: string, userId: string) {
  const m = await tx.clubMember.findFirst({ where: { groupId, userId, leftAt: null } });
  if (!m) return;
  await tx.clubMember.update({ where: { id: m.id }, data: { leftAt: new Date() } });
  await tx.clubSuggestion.updateMany({ where: { suggestedByUserId: userId, status: "ACTIVE", round: { groupId, status: "SUGGESTIONS_OPEN" } }, data: { status: "WITHDRAWN" } });
  await tx.clubVote.deleteMany({ where: { userId, round: { groupId, status: "VOTING_OPEN" } } });
  if (m.role === "OWNER") {
    const next = await tx.clubMember.findFirst({ where: { groupId, leftAt: null }, orderBy: { joinedAt: "asc" } });
    if (next) await tx.clubMember.update({ where: { id: next.id }, data: { role: "OWNER" } });
    else await tx.clubGroup.update({ where: { id: groupId }, data: { status: "ARCHIVED" } });
  }
}

export async function leaveGroup(userId: string, groupId: string) {
  await membership(userId, groupId);
  await prisma.$transaction((tx) => deactivate(tx, groupId, userId));
}

export async function removeMember(userId: string, groupId: string, memberUserId: string) {
  await ownership(userId, groupId);
  if (memberUserId === userId) throw new UserError("Para sair do grupo, use “Sair do grupo”.");
  await prisma.$transaction((tx) => deactivate(tx, groupId, memberUserId));
}

// ───────── Convites (token aleatório, só o hash no banco) ─────────

export async function createInvite(userId: string, groupId: string, expiresInDays: number | null) {
  await ownership(userId, groupId);
  if (!(await rateLimit(`club-invite:${userId}`, 20, 3600_000))) throw new UserError("Muitos convites em pouco tempo. Tente mais tarde.");
  const token = newShareToken();
  await prisma.clubInvite.create({
    data: { groupId, tokenHash: hashShareToken(token), createdByUserId: userId, expiresAt: expiresInDays ? new Date(Date.now() + expiresInDays * 86_400_000) : null },
  });
  return token;
}

export async function revokeInvite(userId: string, groupId: string, inviteId: string) {
  await ownership(userId, groupId);
  await prisma.clubInvite.updateMany({ where: { id: inviteId, groupId, revokedAt: null }, data: { revokedAt: new Date() } });
}

async function activeInvite(token: string) {
  if (token.length > 100) return null;
  const inv = await prisma.clubInvite.findUnique({ where: { tokenHash: hashShareToken(token) }, include: { group: { select: { id: true, name: true, description: true, status: true } } } });
  if (!inv || inv.revokedAt || (inv.expiresAt && inv.expiresAt <= new Date()) || inv.group.status !== "ACTIVE") return null;
  return inv;
}

export async function previewInvite(token: string) {
  return (await activeInvite(token))?.group ?? null;
}

/** Chamado só depois de requireActiveAccess: quem não tem acesso ativo não chega aqui. */
export async function acceptInvite(userId: string, token: string) {
  if (!(await rateLimit(`club-accept:${userId}`, 20, 3600_000))) throw new UserError("Muitas tentativas. Tente mais tarde.");
  const inv = await activeInvite(token);
  if (!inv) throw new UserError("Convite inválido, revogado ou expirado.");
  // Índice parcial (groupId, userId) WHERE leftAt IS NULL: aceitar duas vezes não duplica.
  await prisma.clubMember.createMany({ data: [{ groupId: inv.groupId, userId }], skipDuplicates: true });
  return inv.groupId;
}

// ───────── Rodadas, sugestões e votos ─────────

export async function openRound(userId: string, groupId: string) {
  await ownership(userId, groupId);
  try {
    await prisma.clubVotingRound.create({ data: { groupId, createdByUserId: userId } });
  } catch (e) {
    if (isUnique(e)) throw new UserError("Já existe uma rodada aberta neste grupo."); // índice parcial (BR-024)
    throw e;
  }
}

export async function addSuggestion(userId: string, groupId: string, kind: MediaKind, tmdbId: number) {
  await membership(userId, groupId);
  const media = await ensureMedia(kind, tmdbId);
  await prisma.$transaction(async (tx) => {
    const round = await lockActiveRound(tx, groupId);
    const mine = await tx.clubSuggestion.count({ where: { roundId: round.id, suggestedByUserId: userId, status: "ACTIVE" } });
    const block = suggestionBlock(round.status, mine);
    if (block) throw new UserError(block);
    const existing = await tx.clubSuggestion.findUnique({ where: { roundId_mediaId: { roundId: round.id, mediaId: media.id } } });
    if (existing?.status === "ACTIVE") throw new UserError("Este título já foi sugerido nesta rodada.");
    if (existing) await tx.clubSuggestion.update({ where: { id: existing.id }, data: { status: "ACTIVE", suggestedByUserId: userId, createdAt: new Date() } });
    else await tx.clubSuggestion.create({ data: { roundId: round.id, mediaId: media.id, suggestedByUserId: userId } });
  });
}

export async function withdrawSuggestion(userId: string, groupId: string, suggestionId: string) {
  await membership(userId, groupId);
  await prisma.$transaction(async (tx) => {
    const round = await lockActiveRound(tx, groupId);
    if (round.status !== "SUGGESTIONS_OPEN") throw new UserError("As sugestões desta rodada estão fechadas.");
    const r = await tx.clubSuggestion.updateMany({ where: { id: suggestionId, roundId: round.id, suggestedByUserId: userId, status: "ACTIVE" }, data: { status: "WITHDRAWN" } });
    if (r.count === 0) throw new UserError("Sugestão não encontrada.");
  });
}

export async function openVoting(userId: string, groupId: string) {
  await ownership(userId, groupId);
  await prisma.$transaction(async (tx) => {
    const round = await lockActiveRound(tx, groupId);
    if (round.status !== "SUGGESTIONS_OPEN") throw new UserError("A votação já está aberta.");
    if ((await tx.clubSuggestion.count({ where: { roundId: round.id, status: "ACTIVE" } })) === 0) throw new UserError("Ainda não há sugestões.");
    await tx.clubVotingRound.update({ where: { id: round.id }, data: { status: "VOTING_OPEN", votingOpenedAt: new Date() } });
  });
}

/** Um voto por pessoa por rodada (unique roundId+userId); votar de novo troca o voto. */
export async function castVote(userId: string, groupId: string, suggestionId: string) {
  await membership(userId, groupId);
  await prisma.$transaction(async (tx) => {
    const round = await lockActiveRound(tx, groupId);
    const s = await tx.clubSuggestion.findFirst({ where: { id: suggestionId, roundId: round.id }, select: { status: true } });
    const block = voteBlock(round.status, s);
    if (block) throw new UserError(block);
    await tx.clubVote.upsert({
      where: { roundId_userId: { roundId: round.id, userId } },
      create: { roundId: round.id, userId, suggestionId },
      update: { suggestionId },
    });
  });
}

export async function closeVoting(userId: string, groupId: string) {
  await ownership(userId, groupId);
  await prisma.$transaction(async (tx) => {
    const round = await lockActiveRound(tx, groupId);
    if (round.status !== "VOTING_OPEN") throw new UserError("A votação não está aberta.");
    const [sugs, votes] = await Promise.all([
      tx.clubSuggestion.findMany({ where: { roundId: round.id, status: "ACTIVE" }, select: { id: true }, orderBy: { createdAt: "asc" } }),
      tx.clubVote.findMany({ where: { roundId: round.id }, select: { suggestionId: true } }),
    ]);
    const { winners } = tally(sugs.map((s) => s.id), votes);
    const closedAt = new Date();
    await tx.clubVotingRound.update({
      where: { id: round.id },
      data:
        winners.length === 1
          ? { status: "SELECTED", selectedSuggestionId: winners[0], closedAt }
          : { status: "CLOSED", closedAt, tieResolution: { pending: true, tiedSuggestionIds: winners } satisfies Tie },
    });
  });
}

export async function cancelRound(userId: string, groupId: string) {
  await ownership(userId, groupId);
  await prisma.$transaction(async (tx) => {
    const round = await lockActiveRound(tx, groupId);
    await tx.clubVotingRound.update({ where: { id: round.id }, data: { status: "CLOSED", closedAt: new Date() } });
  });
}

/** Empate (PRD §15.5): escolha manual entre os empatados ou nova votação só com eles. Fica no histórico. */
export async function resolveTie(userId: string, groupId: string, roundId: string, choice: { method: "manual"; suggestionId: string } | { method: "runoff" }) {
  await ownership(userId, groupId);
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "ClubVotingRound" WHERE "id" = ${roundId} AND "groupId" = ${groupId} FOR UPDATE`;
    const round = await tx.clubVotingRound.findFirst({ where: { id: roundId, groupId, status: "CLOSED" } });
    const tie = round?.tieResolution as Tie | null;
    if (!round || !tie?.pending) throw new UserError("Não há empate pendente nesta rodada.");
    const at = new Date().toISOString();
    if (choice.method === "manual") {
      if (!tie.tiedSuggestionIds.includes(choice.suggestionId)) throw new UserError("Escolha um dos títulos empatados.");
      await tx.clubVotingRound.update({
        where: { id: round.id },
        data: { status: "SELECTED", selectedSuggestionId: choice.suggestionId, tieResolution: { method: "manual", tiedSuggestionIds: tie.tiedSuggestionIds, chosenSuggestionId: choice.suggestionId, at } satisfies Tie },
      });
      return;
    }
    const tied = await tx.clubSuggestion.findMany({ where: { id: { in: tie.tiedSuggestionIds } }, select: { mediaId: true, suggestedByUserId: true } });
    let child;
    try {
      child = await tx.clubVotingRound.create({ data: { groupId, createdByUserId: userId, status: "VOTING_OPEN", votingOpenedAt: new Date(), parentRoundId: round.id } });
    } catch (e) {
      if (isUnique(e)) throw new UserError("Já existe uma rodada aberta neste grupo.");
      throw e;
    }
    await tx.clubSuggestion.createMany({ data: tied.map((t) => ({ ...t, roundId: child.id })) });
    await tx.clubVotingRound.update({ where: { id: round.id }, data: { tieResolution: { method: "runoff", tiedSuggestionIds: tie.tiedSuggestionIds, childRoundId: child.id, at } satisfies Tie } });
  });
}

// ───────── Conteúdo escolhido ─────────

/** “Assisti” / “Já assisti”: libera a nota pessoal para o grupo (PRD §15.7). */
export async function setPickWatched(userId: string, groupId: string, suggestionId: string, watched: boolean) {
  await membership(userId, groupId);
  const pick = await prisma.clubSuggestion.findFirst({ where: { id: suggestionId, selectedIn: { groupId, status: "SELECTED" } }, select: { id: true } });
  if (!pick) throw new UserError("Conteúdo escolhido não encontrado.");
  if (watched) await prisma.clubPickWatch.createMany({ data: [{ suggestionId, userId }], skipDuplicates: true });
  else await prisma.clubPickWatch.deleteMany({ where: { suggestionId, userId } });
}

// ───────── Leitura ─────────

export async function getGroupView(userId: string, groupId: string) {
  const me = await membership(userId, groupId);
  const now = new Date();
  const [members, rounds, invites] = await Promise.all([
    prisma.clubMember.findMany({ where: { groupId, leftAt: null }, include: { user: { select: { id: true, name: true, image: true } } }, orderBy: { joinedAt: "asc" } }),
    prisma.clubVotingRound.findMany({
      where: { groupId },
      orderBy: { openedAt: "desc" },
      take: 20, // shortcut: histórico mostra as 20 rodadas mais recentes; paginar se algum grupo passar disso
      include: {
        suggestions: {
          orderBy: { createdAt: "asc" },
          include: { media: { select: MEDIA }, votes: { select: { userId: true } }, pickWatches: { select: { userId: true }, orderBy: { watchedAt: "asc" } } },
        },
      },
    }),
    me.role === "OWNER"
      ? prisma.clubInvite.findMany({ where: { groupId, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
  ]);

  const ids = new Set(rounds.flatMap((r) => r.suggestions.flatMap((s) => [s.suggestedByUserId, ...s.pickWatches.map((w) => w.userId)])));
  const names = new Map((await prisma.user.findMany({ where: { id: { in: [...ids] } }, select: { id: true, name: true } })).map((u) => [u.id, u.name]));
  const nameOf = (id: string) => names.get(id) ?? "Ex-participante";

  const view = await Promise.all(
    rounds.map(async (r) => {
      const active = r.suggestions.filter((s) => s.status === "ACTIVE");
      const { counts } = tally(active.map((s) => s.id), r.suggestions.flatMap((s) => s.votes.map(() => ({ suggestionId: s.id }))));
      const selected = r.suggestions.find((s) => s.id === r.selectedSuggestionId);
      return {
        id: r.id,
        status: r.status,
        openedAt: r.openedAt,
        closedAt: r.closedAt,
        isRunoff: !!r.parentRoundId,
        tie: r.tieResolution as Tie | null,
        voters: r.suggestions.reduce((n, s) => n + s.votes.length, 0),
        myVote: r.suggestions.find((s) => s.votes.some((v) => v.userId === userId))?.id ?? null,
        suggestions: active.map((s) => ({
          id: s.id,
          media: s.media,
          by: nameOf(s.suggestedByUserId),
          mine: s.suggestedByUserId === userId,
          votes: r.status === "VOTING_OPEN" ? null : counts.get(s.id)!, // resultado só depois de encerrar
        })),
        pick: selected
          ? {
              id: selected.id,
              media: selected.media,
              by: nameOf(selected.suggestedByUserId),
              iWatched: selected.pickWatches.some((w) => w.userId === userId),
              // Só quem registrou entra aqui: nota liberada; comentário nunca.
              watchers: await Promise.all(
                selected.pickWatches.map(async (w) => ({
                  name: nameOf(w.userId),
                  ...releasedRating(true, (await personalRating(w.userId, selected.media))?.ratingHalfSteps ?? null),
                })),
              ),
            }
          : null,
      };
    }),
  );

  return {
    group: me.group,
    isOwner: me.role === "OWNER",
    members: members.map((m) => ({ userId: m.userId, name: m.user.name, image: m.user.image, role: m.role, me: m.userId === userId })),
    invites,
    current: view.find((r) => (ACTIVE as string[]).includes(r.status)) ?? null,
    pendingTie: view[0]?.status === "CLOSED" && view[0].tie?.pending ? view[0] : null, // só o empate da rodada mais recente
    history: view.filter((r) => r.status === "CLOSED" || r.status === "SELECTED"),
  };
}

export type GroupView = Awaited<ReturnType<typeof getGroupView>>;
export type RoundView = GroupView["history"][number];

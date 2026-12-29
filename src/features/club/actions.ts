"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { UserError } from "@/lib/errors";
import { requireActiveAccess } from "@/server/authorization/guards";
import * as club from "@/server/services/club";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const id = z.string().cuid();
const groupData = z.object({
  name: z.string().trim().min(2, "Nome muito curto.").max(60, "Nome muito longo."),
  description: z.string().trim().max(300, "Descrição muito longa.").transform((d) => d || null),
});

/** Valida, executa e traduz erros: só UserError chega ao usuário. */
async function run<T>(groupId: unknown, fn: (userId: string, groupId: string) => Promise<T>): Promise<Result<T>> {
  const user = await requireActiveAccess();
  const g = id.safeParse(groupId);
  if (!g.success) return { ok: false, error: "Grupo inválido." };
  try {
    const data = await fn(user.id, g.data);
    revalidatePath(`/app/clube/${g.data}`);
    return { ok: true, data };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0].message };
    throw e;
  }
}

export async function createGroupAction(input: { name: string; description: string }): Promise<Result> {
  const user = await requireActiveAccess();
  const d = groupData.safeParse(input);
  if (!d.success) return { ok: false, error: d.error.issues[0].message };
  const groupId = await club.createGroup(user.id, d.data);
  revalidatePath("/app/clube");
  redirect(`/app/clube/${groupId}`);
}

export const updateGroupAction = async (groupId: string, input: { name: string; description: string }) =>
  run(groupId, (u, g) => club.updateGroup(u, g, groupData.parse(input)));

export async function leaveGroupAction(groupId: string): Promise<Result> {
  const r = await run(groupId, club.leaveGroup);
  if (r.ok) redirect("/app/clube");
  return r;
}

export const removeMemberAction = async (groupId: string, memberUserId: string) => run(groupId, (u, g) => club.removeMember(u, g, id.parse(memberUserId)));

export const createInviteAction = async (groupId: string, expiresInDays: 7 | 30 | null) =>
  run(groupId, async (u, g) => `/app/clube/convite/${await club.createInvite(u, g, z.union([z.literal(7), z.literal(30), z.null()]).parse(expiresInDays))}`);

export const revokeInviteAction = async (groupId: string, inviteId: string) => run(groupId, (u, g) => club.revokeInvite(u, g, id.parse(inviteId)));

export async function acceptInviteAction(token: string): Promise<Result> {
  const user = await requireActiveAccess();
  const t = z.string().min(20).max(100).safeParse(token);
  if (!t.success) return { ok: false, error: "Convite inválido." };
  let groupId: string;
  try {
    groupId = await club.acceptInvite(user.id, t.data);
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    throw e;
  }
  revalidatePath("/app/clube");
  redirect(`/app/clube/${groupId}`);
}

export const openRoundAction = async (groupId: string) => run(groupId, club.openRound);

export const addSuggestionAction = async (groupId: string, input: { kind: "movie" | "tv"; tmdbId: number }) =>
  run(groupId, (u, g) => {
    const d = z.object({ kind: z.enum(["movie", "tv"]), tmdbId: z.number().int().positive() }).parse(input);
    return club.addSuggestion(u, g, d.kind, d.tmdbId);
  });

export const withdrawSuggestionAction = async (groupId: string, suggestionId: string) => run(groupId, (u, g) => club.withdrawSuggestion(u, g, id.parse(suggestionId)));
export const openVotingAction = async (groupId: string) => run(groupId, club.openVoting);
export const voteAction = async (groupId: string, suggestionId: string) => run(groupId, (u, g) => club.castVote(u, g, id.parse(suggestionId)));
export const closeVotingAction = async (groupId: string) => run(groupId, club.closeVoting);
export const cancelRoundAction = async (groupId: string) => run(groupId, club.cancelRound);

export const resolveTieAction = async (groupId: string, roundId: string, choice: { method: "manual"; suggestionId: string } | { method: "runoff" }) =>
  run(groupId, (u, g) =>
    club.resolveTie(
      u,
      g,
      id.parse(roundId),
      z.discriminatedUnion("method", [z.object({ method: z.literal("manual"), suggestionId: id }), z.object({ method: z.literal("runoff") })]).parse(choice),
    ),
  );

export const pickWatchedAction = async (groupId: string, suggestionId: string, watched: boolean) =>
  run(groupId, (u, g) => club.setPickWatched(u, g, id.parse(suggestionId), z.boolean().parse(watched)));

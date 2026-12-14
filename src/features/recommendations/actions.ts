"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAccess } from "@/server/authorization/guards";
import { markNotInterested, unmarkNotInterested } from "@/server/services/recommendations";

type Result = { ok: true } | { ok: false; error: string };

export async function notInterestedAction(input: { kind: "movie" | "tv"; tmdbId: number }): Promise<Result> {
  const user = await requireActiveAccess();
  const d = z.object({ kind: z.enum(["movie", "tv"]), tmdbId: z.number().int().positive() }).safeParse(input);
  if (!d.success) return { ok: false, error: "Título inválido." };
  try {
    await markNotInterested(user.id, d.data.kind, d.data.tmdbId);
  } catch {
    return { ok: false, error: "Não foi possível salvar agora. Tente de novo." };
  }
  revalidatePath("/app/recomendacoes");
  return { ok: true };
}

export async function undoNotInterestedAction(mediaId: string): Promise<Result> {
  const user = await requireActiveAccess();
  const id = z.string().cuid().safeParse(mediaId);
  if (!id.success) return { ok: false, error: "Título inválido." };
  await unmarkNotInterested(user.id, id.data); // filtra por userId: não mexe em dados de outra pessoa
  revalidatePath("/app/recomendacoes");
  return { ok: true };
}

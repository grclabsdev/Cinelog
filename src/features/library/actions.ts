"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ratingSchema, toHalfSteps } from "@/lib/domain/rating";
import { UserError } from "@/lib/errors";
import { requireActiveAccess } from "@/server/authorization/guards";
import { searchCatalog, type SearchItem } from "@/server/integrations/tmdb";
import * as library from "@/server/services/library";

const kind = z.enum(["movie", "tv"]);
const tmdbId = z.number().int().positive();
const review = z.string().trim().max(5000).nullable().transform((v) => v || null);
// Função: o limite "amanhã" é calculado a cada chamada, não quando o módulo carrega.
const watchedAt = () => z.coerce.date().min(new Date("1900-01-01"), "Data inválida.").max(new Date(Date.now() + 86_400_000), "Data no futuro.");

type Result = { ok: true } | { ok: false; error: string };

async function run(fn: () => Promise<void>, paths: string[]): Promise<Result> {
  try {
    await fn();
    paths.forEach((p) => revalidatePath(p));
    return { ok: true };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0].message };
    return { ok: false, error: e instanceof UserError ? e.message : "Algo deu errado. Tente novamente." };
  }
}

const titlePath = (k: string, id: number) => `/app/titulo/${k}/${id}`;

export type SearchHit = SearchItem & { status: string | null };

/** Busca no catálogo inteiro; `status` marca o que já está na biblioteca de quem buscou. */
export async function searchAction(input: { query: string }): Promise<{ ok: true; items: SearchHit[] } | { ok: false; error: string }> {
  const user = await requireActiveAccess();
  const p = z.object({ query: z.string().trim().min(2).max(100) }).safeParse(input);
  if (!p.success) return { ok: true, items: [] };
  try {
    const items = await searchCatalog(p.data.query);
    const status = await library.statusesFor(user.id, items);
    return { ok: true, items: items.map((i) => ({ ...i, status: status.get(`${i.mediaType}:${i.id}`) ?? null })) };
  } catch {
    return { ok: false, error: "O catálogo está indisponível agora. Sua biblioteca continua acessível." };
  }
}

export async function saveMovieAction(input: { tmdbId: number; watchedAt: string; rating: number | null; review: string | null }) {
  const user = await requireActiveAccess();
  return run(async () => {
    const d = z.object({ tmdbId, watchedAt: watchedAt(), rating: ratingSchema, review }).parse(input);
    await library.saveMovieRecord(user.id, d.tmdbId, { watchedAt: d.watchedAt, ratingHalfSteps: toHalfSteps(d.rating), review: d.review });
  }, [titlePath("movie", input.tmdbId), "/app/biblioteca", "/app/lista-desejos"]);
}

export async function removeRecordAction(input: { kind: "movie" | "tv"; tmdbId: number }) {
  const user = await requireActiveAccess();
  return run(async () => {
    const d = z.object({ kind, tmdbId }).parse(input);
    await library.removeRecord(user.id, d.kind, d.tmdbId);
  }, [titlePath(input.kind, input.tmdbId), "/app/biblioteca", "/app/proximos-episodios"]);
}

export async function watchlistAction(input: { kind: "movie" | "tv"; tmdbId: number; on: boolean }) {
  const user = await requireActiveAccess();
  return run(async () => {
    const d = z.object({ kind, tmdbId, on: z.boolean() }).parse(input);
    await library.setWatchlist(user.id, d.kind, d.tmdbId, d.on);
  }, [titlePath(input.kind, input.tmdbId), "/app/lista-desejos"]);
}

export async function seriesStatusAction(input: { tmdbId: number; status: string }) {
  const user = await requireActiveAccess();
  return run(async () => {
    const d = z.object({ tmdbId, status: z.enum(["WATCHING", "PAUSED", "COMPLETED", "DROPPED"]) }).parse(input);
    await library.setSeriesStatus(user.id, d.tmdbId, d.status);
  }, [titlePath("tv", input.tmdbId), "/app/biblioteca", "/app/proximos-episodios"]);
}

const episodeRef = { tvId: tmdbId, season: z.number().int().min(0), episode: z.number().int().min(1) };

export async function saveEpisodeAction(input: { tvId: number; season: number; episode: number; watchedAt?: string; rating?: number | null; review?: string | null }) {
  const user = await requireActiveAccess();
  return run(async () => {
    const d = z
      .object({ ...episodeRef, watchedAt: watchedAt().optional(), rating: ratingSchema.optional(), review: review.optional() })
      .parse(input);
    await library.saveEpisodeWatch(user.id, d.tvId, d.season, d.episode, {
      watchedAt: d.watchedAt,
      ...(d.rating !== undefined ? { ratingHalfSteps: toHalfSteps(d.rating) } : {}),
      ...(d.review !== undefined ? { review: d.review } : {}),
    });
  }, [titlePath("tv", input.tvId), "/app/proximos-episodios"]);
}

export async function markUpToAction(input: { tvId: number; season: number; episode: number }): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const user = await requireActiveAccess();
  let count = 0;
  const r = await run(async () => {
    const d = z.object(episodeRef).parse(input);
    count = await library.markEpisodesUpTo(user.id, d.tvId, d.season, d.episode);
  }, [titlePath("tv", input.tvId), "/app/proximos-episodios", "/app"]);
  return r.ok ? { ok: true, count } : r;
}

export async function removeEpisodeAction(input: { tvId: number; season: number; episode: number }) {
  const user = await requireActiveAccess();
  return run(async () => {
    const d = z.object(episodeRef).parse(input);
    await library.removeEpisodeWatch(user.id, d.tvId, d.season, d.episode);
  }, [titlePath("tv", input.tvId), "/app/proximos-episodios"]);
}

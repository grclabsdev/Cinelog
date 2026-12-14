"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ratingSchema, toHalfSteps } from "@/lib/domain/rating";
import { requireActiveAccess } from "@/server/authorization/guards";
import { searchCatalog, type SearchItem } from "@/server/integrations/tmdb";
import * as library from "@/server/services/library";

const kind = z.enum(["movie", "tv"]);
const tmdbId = z.number().int().positive();
const review = z.string().trim().max(5000).nullable().transform((v) => v || null);

type Result = { ok: true } | { ok: false; error: string };

async function run(fn: () => Promise<void>, paths: string[]): Promise<Result> {
  try {
    await fn();
    paths.forEach((p) => revalidatePath(p));
    return { ok: true };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0].message };
    return { ok: false, error: e instanceof Error ? e.message : "Algo deu errado. Tente novamente." };
  }
}

const titlePath = (k: string, id: number) => `/app/titulo/${k}/${id}`;

export async function searchAction(input: { query: string; year?: number }): Promise<{ ok: true; items: SearchItem[] } | { ok: false; error: string }> {
  await requireActiveAccess();
  const p = z.object({ query: z.string().trim().min(2).max(100), year: z.number().int().min(1870).max(2100).optional() }).safeParse(input);
  if (!p.success) return { ok: true, items: [] };
  try {
    return { ok: true, items: await searchCatalog(p.data.query, p.data.year) };
  } catch {
    return { ok: false, error: "O catálogo está indisponível agora. Sua biblioteca continua acessível." };
  }
}

export async function saveMovieAction(input: { tmdbId: number; watchedAt: string; rating: number | null; review: string | null }) {
  const user = await requireActiveAccess();
  return run(async () => {
    const d = z.object({ tmdbId, watchedAt: z.coerce.date().max(new Date(Date.now() + 86400000), "Data no futuro."), rating: ratingSchema, review }).parse(input);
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
      .object({ ...episodeRef, watchedAt: z.coerce.date().optional(), rating: ratingSchema.optional(), review: review.optional() })
      .parse(input);
    await library.saveEpisodeWatch(user.id, d.tvId, d.season, d.episode, {
      watchedAt: d.watchedAt,
      ...(d.rating !== undefined ? { ratingHalfSteps: toHalfSteps(d.rating) } : {}),
      ...(d.review !== undefined ? { review: d.review } : {}),
    });
  }, [titlePath("tv", input.tvId), "/app/proximos-episodios"]);
}

export async function removeEpisodeAction(input: { tvId: number; season: number; episode: number }) {
  const user = await requireActiveAccess();
  return run(async () => {
    const d = z.object(episodeRef).parse(input);
    await library.removeEpisodeWatch(user.id, d.tvId, d.season, d.episode);
  }, [titlePath("tv", input.tvId), "/app/proximos-episodios"]);
}

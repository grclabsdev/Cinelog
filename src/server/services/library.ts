import "server-only";
import type { MediaType, UserMediaStatus } from "@/generated/prisma/client";
import { episodeKey, findNextEpisode, releasedProgress } from "@/lib/domain/episodes";
import { seriesAverage } from "@/lib/domain/rating";
import { prisma } from "@/server/db";
import { getAllEpisodes, getSeason, getTitleDetails, type MediaKind } from "@/server/integrations/tmdb";

const toType = (k: MediaKind): MediaType => (k === "movie" ? "MOVIE" : "TV");

/** Garante a cópia local dos metadados usados pela biblioteca (sobrevive a quedas do TMDB — PRD §7.10). */
export async function ensureMedia(kind: MediaKind, tmdbId: number) {
  const mediaType = toType(kind);
  const existing = await prisma.media.findUnique({ where: { mediaType_tmdbId: { mediaType, tmdbId } } });
  const fresh = existing && Date.now() - existing.metadataFetchedAt.getTime() < 24 * 3600 * 1000;
  if (fresh) return existing;
  try {
    const d = await getTitleDetails(kind, tmdbId);
    const data = {
      title: d.title,
      originalTitle: d.originalTitle,
      overview: d.overview,
      releaseDate: d.releaseDate,
      posterPath: d.posterPath,
      backdropPath: d.backdropPath,
      genres: d.genres,
      runtime: d.runtime,
      seriesStatus: d.status,
      voteAverage: d.voteAverage,
      voteCount: d.voteCount,
      metadataFetchedAt: new Date(),
    };
    return await prisma.media.upsert({
      where: { mediaType_tmdbId: { mediaType, tmdbId } },
      create: { mediaType, tmdbId, ...data },
      update: data,
    });
  } catch (err) {
    if (existing) return existing; // falha do catálogo nunca derruba o registro pessoal
    throw err;
  }
}

export async function getPersonalState(userId: string, kind: MediaKind, tmdbId: number) {
  const media = await prisma.media.findUnique({ where: { mediaType_tmdbId: { mediaType: toType(kind), tmdbId } } });
  if (!media) return { media: null, entry: null, watches: [] };
  const [entry, watches] = await Promise.all([
    prisma.userMedia.findUnique({ where: { userId_mediaId: { userId, mediaId: media.id } } }),
    kind === "tv"
      ? prisma.episodeWatch.findMany({
          where: { userId, episode: { seriesMediaId: media.id } },
          include: { episode: { select: { seasonNumber: true, episodeNumber: true } } },
        })
      : Promise.resolve([]),
  ]);
  return { media, entry, watches };
}

export async function saveMovieRecord(
  userId: string,
  tmdbId: number,
  input: { watchedAt: Date; ratingHalfSteps: number | null; review: string | null },
) {
  const media = await ensureMedia("movie", tmdbId);
  // Única operação: marca assistido e tira da lista de desejos (PRD §10).
  await prisma.userMedia.upsert({
    where: { userId_mediaId: { userId, mediaId: media.id } },
    create: { userId, mediaId: media.id, status: "WATCHED", ...input },
    update: { status: "WATCHED", addedToListAt: null, ...input },
  });
}

export async function removeRecord(userId: string, kind: MediaKind, tmdbId: number) {
  const media = await prisma.media.findUnique({ where: { mediaType_tmdbId: { mediaType: toType(kind), tmdbId } } });
  if (!media) return;
  await prisma.$transaction([
    prisma.episodeWatch.deleteMany({ where: { userId, episode: { seriesMediaId: media.id } } }),
    prisma.userMedia.deleteMany({ where: { userId, mediaId: media.id } }),
  ]);
}

export async function setWatchlist(userId: string, kind: MediaKind, tmdbId: number, on: boolean) {
  const media = await ensureMedia(kind, tmdbId);
  const where = { userId_mediaId: { userId, mediaId: media.id } };
  if (on) {
    const existing = await prisma.userMedia.findUnique({ where });
    if (existing) return; // já assistido/acompanhando: não duplica na lista
    await prisma.userMedia.create({ data: { userId, mediaId: media.id, status: "WANT_TO_WATCH", addedToListAt: new Date() } });
  } else {
    await prisma.userMedia.deleteMany({ where: { userId, mediaId: media.id, status: "WANT_TO_WATCH" } });
  }
}

const SERIES_STATUSES: UserMediaStatus[] = ["WATCHING", "PAUSED", "COMPLETED", "DROPPED"];

export async function setSeriesStatus(userId: string, tmdbId: number, status: UserMediaStatus) {
  if (!SERIES_STATUSES.includes(status)) throw new Error("Status inválido para série.");
  const media = await ensureMedia("tv", tmdbId);
  const now = new Date();
  await prisma.userMedia.upsert({
    where: { userId_mediaId: { userId, mediaId: media.id } },
    create: { userId, mediaId: media.id, status, startedAt: now, completedAt: status === "COMPLETED" ? now : null },
    update: { status, addedToListAt: null, ratingHalfSteps: null, completedAt: status === "COMPLETED" ? now : null },
  });
}

export async function saveEpisodeWatch(
  userId: string,
  tvId: number,
  seasonNumber: number,
  episodeNumber: number,
  input: { watchedAt?: Date; ratingHalfSteps?: number | null; review?: string | null },
) {
  const media = await ensureMedia("tv", tvId);
  const season = await getSeason(tvId, seasonNumber);
  const ep = season.episodes.find((e) => e.episodeNumber === episodeNumber);
  if (!ep) throw new Error("Episódio não encontrado no catálogo.");
  if (ep.airDate && new Date(`${ep.airDate}T00:00:00Z`) > new Date()) throw new Error("Este episódio ainda não foi lançado.");

  const seasonRow = await prisma.season.upsert({
    where: { seriesMediaId_seasonNumber: { seriesMediaId: media.id, seasonNumber } },
    create: { seriesMediaId: media.id, seasonNumber, tmdbId: season.id, name: season.name, airDate: season.airDate },
    update: { name: season.name, airDate: season.airDate },
  });
  const epData = { name: ep.name, overview: ep.overview, airDate: ep.airDate, stillPath: ep.stillPath, voteAverage: ep.voteAverage, voteCount: ep.voteCount };
  const episode = await prisma.episode.upsert({
    where: { seriesMediaId_seasonNumber_episodeNumber: { seriesMediaId: media.id, seasonNumber, episodeNumber } },
    create: { seriesMediaId: media.id, seasonId: seasonRow.id, tmdbId: ep.id, seasonNumber, episodeNumber, ...epData },
    update: epData,
  });

  await prisma.$transaction(async (tx) => {
    await tx.episodeWatch.upsert({
      where: { userId_episodeId: { userId, episodeId: episode.id } },
      create: { userId, episodeId: episode.id, watchedAt: input.watchedAt ?? new Date(), ratingHalfSteps: input.ratingHalfSteps ?? null, review: input.review ?? null },
      update: input,
    });
    // Iniciar série substitui WANT_TO_WATCH por WATCHING, sem duplicidade (PRD §10).
    const entry = await tx.userMedia.findUnique({ where: { userId_mediaId: { userId, mediaId: media.id } } });
    if (!entry) {
      await tx.userMedia.create({ data: { userId, mediaId: media.id, status: "WATCHING", startedAt: new Date() } });
    } else if (entry.status === "WANT_TO_WATCH") {
      await tx.userMedia.update({ where: { id: entry.id }, data: { status: "WATCHING", startedAt: new Date(), addedToListAt: null } });
    }
  });
}

export async function removeEpisodeWatch(userId: string, tvId: number, seasonNumber: number, episodeNumber: number) {
  await prisma.episodeWatch.deleteMany({
    where: { userId, episode: { seasonNumber, episodeNumber, series: { mediaType: "TV", tmdbId: tvId } } },
  });
}

export async function seriesSummary(userId: string, mediaId: string) {
  const watches = await prisma.episodeWatch.findMany({ where: { userId, episode: { seriesMediaId: mediaId } }, select: { ratingHalfSteps: true } });
  return { watchedCount: watches.length, ...seriesAverage(watches.map((w) => w.ratingHalfSteps)) };
}

/** Próximo episódio de cada série em WATCHING (PRD §9.2–9.3). Falha de catálogo por série vira estado de erro, não exceção. */
export async function nextEpisodes(userId: string) {
  const series = await prisma.userMedia.findMany({
    where: { userId, status: "WATCHING", media: { mediaType: "TV" } },
    include: { media: true },
    orderBy: { updatedAt: "desc" },
  });
  return Promise.all(
    series.map(async ({ media }) => {
      const watches = await prisma.episodeWatch.findMany({
        where: { userId, episode: { seriesMediaId: media.id } },
        select: { episode: { select: { seasonNumber: true, episodeNumber: true } } },
      });
      const watched = new Set(watches.map((w) => episodeKey(w.episode)));
      try {
        const episodes = await getAllEpisodes(media.tmdbId);
        return { media, next: findNextEpisode(episodes, watched), progress: releasedProgress(episodes, watched), error: false };
      } catch {
        return { media, next: null, progress: null, error: true };
      }
    }),
  );
}

export async function listLibrary(userId: string, filter: { type?: MediaType; status?: UserMediaStatus; q?: string }) {
  return prisma.userMedia.findMany({
    where: {
      userId,
      status: filter.status ?? { not: "WANT_TO_WATCH" },
      media: {
        ...(filter.type ? { mediaType: filter.type } : {}),
        ...(filter.q ? { OR: [{ title: { contains: filter.q, mode: "insensitive" } }, { originalTitle: { contains: filter.q, mode: "insensitive" } }] } : {}),
      },
    },
    include: { media: true },
    orderBy: { updatedAt: "desc" },
    take: 200, // shortcut: sem paginação até a biblioteca passar de 200 itens; trocar por cursor quando necessário
  });
}

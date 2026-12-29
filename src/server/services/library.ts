import "server-only";
import type { MediaType, UserMediaStatus } from "@/generated/prisma/client";
import { episodeKey, findNextEpisode, releasedProgress } from "@/lib/domain/episodes";
import { seriesAverage } from "@/lib/domain/rating";
import { UserError } from "@/lib/errors";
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

export function getEpisodeWatch(userId: string, tvId: number, seasonNumber: number, episodeNumber: number) {
  return prisma.episodeWatch.findFirst({ where: { userId, episode: { seasonNumber, episodeNumber, series: { mediaType: "TV", tmdbId: tvId } } } });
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
    // Listas salvas do antigo Top 10 da vida (ainda saem na exportação): sem registro, o título sai delas.
    prisma.topListItem.deleteMany({ where: { mediaId: media.id, topList: { userId } } }),
  ]);
}

export async function setWatchlist(userId: string, kind: MediaKind, tmdbId: number, on: boolean) {
  const media = await ensureMedia(kind, tmdbId);
  if (on) {
    // Já assistido/acompanhando não volta para a lista; skipDuplicates também absorve clique duplo.
    await prisma.userMedia.createMany({ data: [{ userId, mediaId: media.id, status: "WANT_TO_WATCH", addedToListAt: new Date() }], skipDuplicates: true });
  } else {
    await prisma.userMedia.deleteMany({ where: { userId, mediaId: media.id, status: "WANT_TO_WATCH" } });
  }
}

const SERIES_STATUSES: UserMediaStatus[] = ["WATCHING", "PAUSED", "COMPLETED", "DROPPED"];

export async function setSeriesStatus(userId: string, tmdbId: number, status: UserMediaStatus) {
  if (!SERIES_STATUSES.includes(status)) throw new UserError("Status inválido para série.");
  const media = await ensureMedia("tv", tmdbId);
  const now = new Date();
  await prisma.userMedia.upsert({
    where: { userId_mediaId: { userId, mediaId: media.id } },
    create: { userId, mediaId: media.id, status, startedAt: now, completedAt: status === "COMPLETED" ? now : null },
    update: { status, addedToListAt: null, ratingHalfSteps: null, completedAt: status === "COMPLETED" ? now : null },
  });
  if (status === "WATCHING") await syncSeriesStatus(userId, media.id, tmdbId, "watched"); // tudo visto numa série encerrada = Concluída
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
  if (!ep) throw new UserError("Episódio não encontrado no catálogo.");
  if (ep.airDate && new Date(`${ep.airDate}T00:00:00Z`) > new Date()) throw new UserError("Este episódio ainda não foi lançado.");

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

  const isNew = !(await prisma.episodeWatch.findUnique({ where: { userId_episodeId: { userId, episodeId: episode.id } }, select: { id: true } }));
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
  if (isNew) await syncSeriesStatus(userId, media.id, tvId, "watched");
}

/**
 * O status da série segue os episódios: registrar um episódio novo implica "Assistindo" (retoma pausada ou abandonada),
 * e ver tudo o que foi lançado de uma série encerrada implica "Concluída". Remover um episódio só desfaz o "Concluída".
 */
async function syncSeriesStatus(userId: string, mediaId: string, tvId: number, change: "watched" | "removed") {
  const entry = await prisma.userMedia.findUnique({ where: { userId_mediaId: { userId, mediaId } }, include: { media: { select: { seriesStatus: true } } } });
  if (!entry || entry.status === "WANT_TO_WATCH") return;
  if (change === "removed" && entry.status !== "COMPLETED") return;
  let done = false;
  if (entry.media.seriesStatus === "Ended" || entry.media.seriesStatus === "Canceled") {
    const [episodes, watches] = await Promise.all([
      getAllEpisodes(tvId).catch(() => null),
      prisma.episodeWatch.findMany({ where: { userId, episode: { seriesMediaId: mediaId } }, select: { episode: { select: { seasonNumber: true, episodeNumber: true } } } }),
    ]);
    if (!episodes) return; // catálogo fora: mantém o status atual
    const p = releasedProgress(episodes, new Set(watches.map((w) => episodeKey(w.episode))));
    done = p.released > 0 && p.watched >= p.released;
  }
  const status = done ? "COMPLETED" : "WATCHING";
  if (entry.status !== status) await prisma.userMedia.update({ where: { id: entry.id }, data: { status, completedAt: done ? new Date() : null } });
}

/**
 * "Até aqui": marca como assistidos todos os episódios lançados até `season`x`episode` (sem especiais).
 * Quem começa a registrar no meio de uma série não precisa clicar episódio por episódio. Devolve quantos marcou.
 */
export async function markEpisodesUpTo(userId: string, tvId: number, season: number, episode: number) {
  const media = await ensureMedia("tv", tvId);
  const details = await getTitleDetails("tv", tvId);
  const wanted = details.seasons.filter((s) => s.seasonNumber > 0 && s.seasonNumber <= season);
  const seasons = await Promise.all(wanted.map((s) => getSeason(tvId, s.seasonNumber)));
  const now = new Date();
  const targets = seasons
    .flatMap((s) => s.episodes)
    .filter((e) => (e.seasonNumber < season || e.episodeNumber <= episode) && e.airDate && new Date(`${e.airDate}T00:00:00Z`) <= now);
  if (targets.length === 0) throw new UserError("Nenhum episódio lançado até aqui.");

  // Cópia local em lote (createMany): uma série longa não vira centenas de consultas.
  await prisma.season.createMany({
    data: seasons.map((s, i) => ({ seriesMediaId: media.id, seasonNumber: wanted[i].seasonNumber, tmdbId: s.id, name: s.name, airDate: s.airDate })),
    skipDuplicates: true,
  });
  const seasonIds = new Map((await prisma.season.findMany({ where: { seriesMediaId: media.id }, select: { id: true, seasonNumber: true } })).map((s) => [s.seasonNumber, s.id]));
  await prisma.episode.createMany({
    data: targets.map((e) => ({
      seriesMediaId: media.id, seasonId: seasonIds.get(e.seasonNumber)!, tmdbId: e.id, seasonNumber: e.seasonNumber, episodeNumber: e.episodeNumber,
      name: e.name, overview: e.overview, airDate: e.airDate, stillPath: e.stillPath, voteAverage: e.voteAverage, voteCount: e.voteCount,
    })),
    skipDuplicates: true,
  });
  const keys = new Set(targets.map(episodeKey));
  const rows = (await prisma.episode.findMany({ where: { seriesMediaId: media.id, seasonNumber: { gt: 0, lte: season } }, select: { id: true, seasonNumber: true, episodeNumber: true } })).filter((r) => keys.has(episodeKey(r)));

  const count = await prisma.$transaction(async (tx) => {
    const { count } = await tx.episodeWatch.createMany({ data: rows.map((r) => ({ userId, episodeId: r.id, watchedAt: now })), skipDuplicates: true });
    const entry = await tx.userMedia.findUnique({ where: { userId_mediaId: { userId, mediaId: media.id } } });
    if (!entry) await tx.userMedia.create({ data: { userId, mediaId: media.id, status: "WATCHING", startedAt: now } });
    else if (entry.status === "WANT_TO_WATCH") await tx.userMedia.update({ where: { id: entry.id }, data: { status: "WATCHING", startedAt: now, addedToListAt: null } });
    return count;
  });
  if (count > 0) await syncSeriesStatus(userId, media.id, tvId, "watched");
  return count;
}

export async function removeEpisodeWatch(userId: string, tvId: number, seasonNumber: number, episodeNumber: number) {
  const { count } = await prisma.episodeWatch.deleteMany({
    where: { userId, episode: { seasonNumber, episodeNumber, series: { mediaType: "TV", tmdbId: tvId } } },
  });
  const media = count ? await prisma.media.findUnique({ where: { mediaType_tmdbId: { mediaType: "TV", tmdbId: tvId } }, select: { id: true } }) : null;
  if (media) await syncSeriesStatus(userId, media.id, tvId, "removed");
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

/** Status na biblioteca para uma lista de títulos do catálogo, por chave "movie:123" / "tv:456". */
export async function statusesFor(userId: string, items: { mediaType: MediaKind; id: number }[]) {
  const ids = (k: MediaKind) => items.filter((i) => i.mediaType === k).map((i) => i.id);
  const rows = await prisma.userMedia.findMany({
    where: { userId, media: { OR: [{ mediaType: "MOVIE", tmdbId: { in: ids("movie") } }, { mediaType: "TV", tmdbId: { in: ids("tv") } }] } },
    select: { status: true, media: { select: { mediaType: true, tmdbId: true } } },
  });
  return new Map(rows.map((r) => [`${r.media.mediaType === "MOVIE" ? "movie" : "tv"}:${r.media.tmdbId}`, r.status]));
}

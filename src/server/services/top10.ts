import "server-only";
import { cache } from "react";
import { localYear, rankYear, yearReview } from "@/lib/domain/top10";
import { prisma } from "@/server/db";

const MEDIA_SELECT = { id: true, tmdbId: true, mediaType: true, title: true, posterPath: true, releaseDate: true, overview: true } as const;

export async function userTimezone(userId: string) {
  const pref = await prisma.userPreference.findUnique({ where: { userId }, select: { timezone: true } });
  return pref?.timezone ?? "America/Sao_Paulo";
}

const genreNames = (g: unknown) => (Array.isArray(g) ? g.map((x: { name: string }) => x.name) : []);

/** Registros do ano (com folga de fuso; o recorte exato é feito no domínio por localYear). */
const loadYear = cache(async (userId: string, year: number) => {
  const timeZone = await userTimezone(userId);
  const window = { gte: new Date(Date.UTC(year - 1, 11, 31)), lt: new Date(Date.UTC(year + 1, 0, 2)) };
  const media = { select: { ...MEDIA_SELECT, genres: true } };
  const [movies, episodes, completed] = await Promise.all([
    prisma.userMedia.findMany({ where: { userId, status: "WATCHED", watchedAt: window, media: { mediaType: "MOVIE" } }, select: { ratingHalfSteps: true, watchedAt: true, media } }),
    prisma.episodeWatch.findMany({ where: { userId, watchedAt: window }, select: { ratingHalfSteps: true, watchedAt: true, episode: { select: { series: media } } } }),
    prisma.userMedia.findMany({ where: { userId, status: "COMPLETED", completedAt: window }, select: { completedAt: true } }),
  ]);
  type M = (typeof movies)[number]["media"];
  const toRated = (m: M, ratingHalfSteps: number | null, watchedAt: Date) => ({ key: m.id, title: m.title, ratingHalfSteps, watchedAt, genres: genreNames(m.genres) });
  return {
    timeZone,
    movies: movies.map((r) => toRated(r.media, r.ratingHalfSteps, r.watchedAt!)),
    episodes: episodes.map((r) => toRated(r.episode.series, r.ratingHalfSteps, r.watchedAt)),
    completedSeriesAt: completed.map((c) => c.completedAt!),
    byId: new Map([...movies.map((r) => r.media), ...episodes.map((r) => r.episode.series)].map((m) => [m.id, m])),
  };
}); // cache: ranking e retrospectiva da mesma página usam uma consulta só

/** Calculado na hora, sem guardar ranking (PRD §19.7). */
export async function getYearTop(userId: string, year: number) {
  const y = await loadYear(userId, year);
  return rankYear(y.movies, y.episodes, year, y.timeZone).map((r) => ({ ...r, media: y.byId.get(r.key)! }));
}

export async function getYearReview(userId: string, year: number) {
  const y = await loadYear(userId, year);
  const review = yearReview(y, year, y.timeZone);
  return { ...review, topMedia: review.topTitle ? y.byId.get(review.topTitle.key)! : null };
}

/** Anos com algum registro, do mais recente ao mais antigo (sempre inclui o ano atual). */
export async function availableYears(userId: string) {
  const timeZone = await userTimezone(userId);
  const [m, e] = await Promise.all([
    prisma.userMedia.aggregate({ where: { userId, watchedAt: { not: null } }, _min: { watchedAt: true } }),
    prisma.episodeWatch.aggregate({ where: { userId }, _min: { watchedAt: true } }),
  ]);
  const current = localYear(new Date(), timeZone);
  const firsts = [m._min.watchedAt, e._min.watchedAt].filter((d): d is Date => !!d).map((d) => localYear(d, timeZone));
  const first = Math.min(current, ...firsts);
  return { current, years: Array.from({ length: current - first + 1 }, (_, i) => current - i) };
}

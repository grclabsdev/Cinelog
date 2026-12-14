import "server-only";
import { UserError } from "@/lib/errors";
import { localYear, rankYear } from "@/lib/domain/top10";
import { prisma } from "@/server/db";

const MEDIA_SELECT = { id: true, tmdbId: true, mediaType: true, title: true, posterPath: true, releaseDate: true, overview: true } as const;

/** Filme assistido ou série com ao menos um episódio assistido (PRD §13.1). */
const eligible = (userId: string) => ({
  OR: [
    { mediaType: "MOVIE" as const, userMedia: { some: { userId, status: "WATCHED" as const } } },
    { mediaType: "TV" as const, episodes: { some: { watches: { some: { userId } } } } },
  ],
});

export async function getLifetimeTop(userId: string) {
  const list = await prisma.topList.findFirst({
    where: { userId, type: "LIFETIME" },
    include: { items: { orderBy: { position: "asc" }, include: { media: { select: MEDIA_SELECT } } } },
  });
  return { id: list?.id ?? null, items: list?.items.map((i) => i.media) ?? [] };
}

export function lifetimeCandidates(userId: string) {
  return prisma.media.findMany({ where: eligible(userId), select: MEDIA_SELECT, orderBy: { title: "asc" } });
}

/** Substitui a lista inteira na ordem dada: cobre adicionar, remover e reordenar. */
export async function saveLifetimeTop(userId: string, mediaIds: string[]) {
  if (mediaIds.length > 10 || new Set(mediaIds).size !== mediaIds.length) throw new UserError("Lista inválida.");
  const ok = await prisma.media.count({ where: { id: { in: mediaIds }, ...eligible(userId) } });
  if (ok !== mediaIds.length) throw new UserError("Só títulos que você já assistiu podem entrar no Top 10.");
  await prisma.$transaction(async (tx) => {
    await tx.topList.createMany({ data: [{ userId, type: "LIFETIME", title: "Top 10 da vida" }], skipDuplicates: true });
    const list = await tx.topList.findFirstOrThrow({ where: { userId, type: "LIFETIME" } });
    await tx.topListItem.deleteMany({ where: { topListId: list.id } });
    await tx.topListItem.createMany({ data: mediaIds.map((mediaId, i) => ({ topListId: list.id, mediaId, position: i + 1 })) });
    await tx.topList.update({ where: { id: list.id }, data: { updatedAt: new Date() } });
  });
}

export async function userTimezone(userId: string) {
  const pref = await prisma.userPreference.findUnique({ where: { userId }, select: { timezone: true } });
  return pref?.timezone ?? "America/Sao_Paulo";
}

/** Calculado na hora, sem guardar ranking (PRD §19.7). */
export async function getYearTop(userId: string, year: number) {
  const timeZone = await userTimezone(userId);
  // Janela com folga de um dia para cobrir qualquer fuso; o recorte exato é feito por localYear.
  const watchedAt = { gte: new Date(Date.UTC(year - 1, 11, 31)), lt: new Date(Date.UTC(year + 1, 0, 2)) };
  const [movies, episodes] = await Promise.all([
    prisma.userMedia.findMany({
      where: { userId, status: "WATCHED", ratingHalfSteps: { not: null }, watchedAt, media: { mediaType: "MOVIE" } },
      select: { ratingHalfSteps: true, watchedAt: true, media: { select: MEDIA_SELECT } },
    }),
    prisma.episodeWatch.findMany({
      where: { userId, ratingHalfSteps: { not: null }, watchedAt },
      select: { ratingHalfSteps: true, watchedAt: true, episode: { select: { series: { select: MEDIA_SELECT } } } },
    }),
  ]);
  const byId = new Map([...movies.map((m) => m.media), ...episodes.map((e) => e.episode.series)].map((m) => [m.id, m]));
  const ranked = rankYear(
    movies.map((m) => ({ key: m.media.id, title: m.media.title, ratingHalfSteps: m.ratingHalfSteps, watchedAt: m.watchedAt! })),
    episodes.map((e) => ({ key: e.episode.series.id, title: e.episode.series.title, ratingHalfSteps: e.ratingHalfSteps, watchedAt: e.watchedAt })),
    year,
    timeZone,
  );
  return ranked.map((r) => ({ ...r, media: byId.get(r.key)! }));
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

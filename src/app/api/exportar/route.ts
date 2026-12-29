import { fromHalfSteps } from "@/lib/domain/rating";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { rateLimit } from "@/server/services/security";

const title = { select: { tmdbId: true, mediaType: true, title: true } } as const;

/** Cópia dos dados pessoais do usuário (PRD fase 7: backup/exportação). Sem tokens, códigos ou dados de outras pessoas. */
export async function GET() {
  const user = await requireActiveAccess();
  if (!(await rateLimit(`export:${user.id}`, 10, 3600_000))) return new Response("Muitas exportações em pouco tempo.", { status: 429 });

  const id = user.id;
  const [pref, platforms, genres, library, episodes, top, notInterested, shares, groups] = await Promise.all([
    prisma.userPreference.findUnique({ where: { userId: id }, select: { region: true, timezone: true, availabilityMode: true } }),
    prisma.userPlatform.findMany({ where: { userId: id }, select: { streamingProvider: { select: { name: true, tmdbProviderId: true } } } }),
    prisma.userGenrePreference.findMany({ where: { userId: id }, select: { genreId: true, preferenceType: true } }),
    prisma.userMedia.findMany({ where: { userId: id }, include: { media: title }, orderBy: { createdAt: "asc" } }),
    prisma.episodeWatch.findMany({
      where: { userId: id },
      include: { episode: { select: { seasonNumber: true, episodeNumber: true, name: true, series: title } } },
      orderBy: { watchedAt: "asc" },
    }),
    // O Top 10 da vida saiu do app, mas quem montou o seu ainda leva a cópia.
    prisma.topList.findFirst({ where: { userId: id, type: "LIFETIME" }, include: { items: { orderBy: { position: "asc" }, include: { media: title } } } }),
    prisma.userNotInterested.findMany({ where: { userId: id }, include: { media: title } }),
    prisma.shareLink.findMany({ where: { ownerUserId: id }, select: { resourceType: true, includeRating: true, includeReview: true, expiresAt: true, revokedAt: true, createdAt: true } }),
    prisma.clubMember.findMany({ where: { userId: id }, select: { role: true, joinedAt: true, leftAt: true, group: { select: { name: true } } } }),
  ]);

  const body = {
    exportedAt: new Date().toISOString(),
    format: "cinelog-export/1",
    note: "Notas na escala 0–5. Dados de títulos vêm do TMDB.",
    profile: { name: user.name, email: user.email },
    preferences: { ...pref, platforms: platforms.map((p) => p.streamingProvider), genres },
    library: library.map((e) => ({
      ...e.media,
      status: e.status,
      watchedAt: e.watchedAt,
      startedAt: e.startedAt,
      completedAt: e.completedAt,
      rating: fromHalfSteps(e.ratingHalfSteps),
      review: e.review,
      addedToListAt: e.addedToListAt,
    })),
    episodes: episodes.map((w) => ({
      series: w.episode.series,
      season: w.episode.seasonNumber,
      episode: w.episode.episodeNumber,
      name: w.episode.name,
      watchedAt: w.watchedAt,
      rating: fromHalfSteps(w.ratingHalfSteps),
      review: w.review,
    })),
    top10Lifetime: top?.items.map((i) => ({ position: i.position, ...i.media })) ?? [],
    notInterested: notInterested.map((n) => n.media),
    shareLinks: shares,
    clubMemberships: groups.map((g) => ({ group: g.group.name, role: g.role, joinedAt: g.joinedAt, leftAt: g.leftAt })),
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="cinelog-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}

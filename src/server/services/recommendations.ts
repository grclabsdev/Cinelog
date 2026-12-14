import "server-only";
import { applyAvailability, POSITIVE_HALF_STEPS, rankCandidates, type Scored, type Seed } from "@/lib/domain/recommendations";
import { prisma } from "@/server/db";
import { type Candidate, getGenres, getStreamingFor, getTmdbRecommendations, type MediaKind } from "@/server/integrations/tmdb";
import { ensureMedia } from "./library";
import { getPreferences } from "./preferences";

const MAX_SEEDS = 6;
const MAX_PROVIDER_LOOKUPS = 30; // limita chamadas ao TMDB por carregamento (todas em cache por horas)
type Cand = Candidate & { key: string; fromSeed: string };
const kindOf = (t: "MOVIE" | "TV"): MediaKind => (t === "MOVIE" ? "movie" : "tv");

export type RecommendationsResult =
  | { state: "no-history" }
  | { state: "no-platforms" }
  | { state: "catalog-error" }
  | {
      state: "ok";
      items: Awaited<ReturnType<typeof buildItems>>;
      mode: "OWN_PLATFORMS_ONLY" | "ALLOW_OTHER_PLATFORMS";
    };

/** "Você pode gostar" (PRD §12). Consulta somente dados do próprio `userId` (BR-019). */
export async function getRecommendations(userId: string): Promise<RecommendationsResult> {
  const { pref, providerIds, genres } = await getPreferences(userId);
  if (pref.availabilityMode === "OWN_PLATFORMS_ONLY" && providerIds.length === 0) return { state: "no-platforms" };

  const [library, notInterested, episodeRatings] = await Promise.all([
    prisma.userMedia.findMany({ where: { userId }, include: { media: true } }),
    prisma.userNotInterested.findMany({ where: { userId }, include: { media: { select: { mediaType: true, tmdbId: true } } } }),
    prisma.episodeWatch.findMany({ where: { userId, ratingHalfSteps: { not: null } }, select: { ratingHalfSteps: true, episode: { select: { seriesMediaId: true } } } }),
  ]);

  // Sementes: filmes com nota ≥ 4 e séries cuja média de episódios é ≥ 4.
  const seriesAvg = new Map<string, { sum: number; n: number }>();
  for (const w of episodeRatings) {
    const a = seriesAvg.get(w.episode.seriesMediaId) ?? { sum: 0, n: 0 };
    seriesAvg.set(w.episode.seriesMediaId, { sum: a.sum + w.ratingHalfSteps!, n: a.n + 1 });
  }
  const scoreOf = (m: (typeof library)[number]) => {
    if (m.media.mediaType === "MOVIE") return m.status === "WATCHED" ? m.ratingHalfSteps : null;
    const a = seriesAvg.get(m.mediaId);
    return a && m.status !== "DROPPED" ? a.sum / a.n : null;
  };
  const seedsWithMedia = library
    .map((m) => ({ m, score: scoreOf(m) }))
    .filter((x): x is { m: (typeof library)[number]; score: number } => x.score !== null && x.score >= POSITIVE_HALF_STEPS)
    .sort((a, b) => b.score - a.score || b.m.updatedAt.getTime() - a.m.updatedAt.getTime())
    .slice(0, MAX_SEEDS);
  if (seedsWithMedia.length === 0) return { state: "no-history" };

  const seeds: Seed[] = seedsWithMedia.map(({ m }) => ({
    key: `${kindOf(m.media.mediaType)}:${m.media.tmdbId}`,
    title: m.media.title,
    genreIds: (m.media.genres as { id: number }[]).map((g) => g.id),
  }));

  let candidates: Cand[];
  let genreList: { id: number; name: string }[];
  try {
    [candidates, genreList] = await Promise.all([
      Promise.all(
        seedsWithMedia.map(async ({ m }) => {
          const seedKey = `${kindOf(m.media.mediaType)}:${m.media.tmdbId}`;
          const recs = await getTmdbRecommendations(kindOf(m.media.mediaType), m.media.tmdbId);
          return recs.map((r) => ({ ...r, key: `${r.mediaType}:${r.id}`, fromSeed: seedKey }));
        }),
      ).then((x) => x.flat()),
      getGenres(),
    ]);
  } catch {
    return { state: "catalog-error" };
  }

  const ranked = rankCandidates(candidates, {
    seeds,
    // Tudo que já está na biblioteca sai: assistidos, lista de desejos, acompanhando e abandonados (PRD §12.3).
    excludedKeys: new Set([
      ...library.map((m) => `${kindOf(m.media.mediaType)}:${m.media.tmdbId}`),
      ...notInterested.map((n) => `${kindOf(n.media.mediaType)}:${n.media.tmdbId}`),
    ]),
    blockedGenres: new Set(genres.filter((g) => g.preferenceType === "EXCLUDE").map((g) => g.genreId)),
    includedGenres: new Set(genres.filter((g) => g.preferenceType === "INCLUDE").map((g) => g.genreId)),
    genreNames: new Map(genreList.map((g) => [g.id, g.name])),
  });

  return { state: "ok", mode: pref.availabilityMode, items: await buildItems(ranked, pref, providerIds, genreList) };
}

async function buildItems(
  ranked: Scored<Cand>[],
  pref: { region: string; availabilityMode: "OWN_PLATFORMS_ONLY" | "ALLOW_OTHER_PLATFORMS" },
  providerIds: number[],
  genreList: { id: number; name: string }[],
) {
  const top = ranked.slice(0, MAX_PROVIDER_LOOKUPS);
  const withProviders = await Promise.all(
    top.map(async (c) => ({ ...c, providers: await getStreamingFor(c.mediaType, c.id, pref.region).catch(() => null) })),
  );
  const names = new Map(genreList.map((g) => [g.id, g.name]));
  return applyAvailability(withProviders, pref.availabilityMode, new Set(providerIds))
    .slice(0, 20)
    .map((it) => ({ ...it, genreNames: it.genreIds.map((g) => names.get(g)).filter(Boolean) as string[] }));
}

export async function markNotInterested(userId: string, kind: MediaKind, tmdbId: number) {
  const media = await ensureMedia(kind, tmdbId);
  await prisma.userNotInterested.upsert({ where: { userId_mediaId: { userId, mediaId: media.id } }, create: { userId, mediaId: media.id }, update: {} });
}

export async function unmarkNotInterested(userId: string, mediaId: string) {
  await prisma.userNotInterested.deleteMany({ where: { userId, mediaId } });
}

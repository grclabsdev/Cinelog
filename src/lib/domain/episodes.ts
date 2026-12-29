export type EpisodeRef = {
  seasonNumber: number;
  episodeNumber: number;
  airDate: string | null; // YYYY-MM-DD (TMDB)
};

export type NextEpisode<E extends EpisodeRef> =
  | { kind: "available"; episode: E }
  | { kind: "waiting"; episode: E | null }
  | { kind: "none" };

export const episodeKey = (e: { seasonNumber: number; episodeNumber: number }) =>
  `${e.seasonNumber}x${e.episodeNumber}`;

export function isReleased(e: Pick<EpisodeRef, "airDate">, now = new Date()) {
  return e.airDate !== null && new Date(`${e.airDate}T00:00:00Z`).getTime() <= now.getTime();
}

/**
 * Primeiro episódio lançado ainda não assistido, em ordem de temporada/episódio (PRD §9.2).
 * Especiais (temporada 0) ficam fora. Lacunas são respeitadas: o primeiro não assistido vence.
 */
export function findNextEpisode<E extends EpisodeRef>(
  episodes: E[],
  watched: Set<string>,
  now = new Date(),
): NextEpisode<E> {
  const ordered = episodes
    .filter((e) => e.seasonNumber > 0)
    .sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber);
  const pending = ordered.filter((e) => !watched.has(episodeKey(e)));
  const available = pending.find((e) => isReleased(e, now));
  if (available) return { kind: "available", episode: available };
  const upcoming = pending.find((e) => !isReleased(e, now));
  if (upcoming) return { kind: "waiting", episode: upcoming.airDate ? upcoming : null };
  return { kind: "none" };
}

/** Progresso sobre episódios lançados (PRD §9.1). */
export function releasedProgress(episodes: EpisodeRef[], watched: Set<string>, now = new Date()) {
  const released = episodes.filter((e) => e.seasonNumber > 0 && isReleased(e, now));
  const done = released.filter((e) => watched.has(episodeKey(e))).length;
  return { released: released.length, watched: done };
}

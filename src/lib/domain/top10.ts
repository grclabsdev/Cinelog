import { createHash, randomBytes } from "node:crypto";

/** Ano civil de `date` no fuso do perfil (BR-020). */
export function localYear(date: Date, timeZone: string): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric" }).format(date));
}

type Rated = { key: string; title: string; ratingHalfSteps: number | null; watchedAt: Date };
export type YearEntry = { key: string; title: string; average: number; count: number; lastWatchedAt: Date };

/**
 * Top 10 do ano (PRD §13.2). `movies` = registros de filme; `episodes` = episódios com `key` da série.
 * Só entra o que foi assistido no ano local E tem nota; série = média dos episódios avaliados no ano.
 */
export function rankYear(movies: Rated[], episodes: Rated[], year: number, timeZone: string): YearEntry[] {
  const groups = new Map<string, { title: string; ratings: number[]; last: Date }>();
  for (const r of [...movies, ...episodes]) {
    if (r.ratingHalfSteps === null || localYear(r.watchedAt, timeZone) !== year) continue;
    const g = groups.get(r.key) ?? { title: r.title, ratings: [], last: r.watchedAt };
    g.ratings.push(r.ratingHalfSteps);
    if (r.watchedAt > g.last) g.last = r.watchedAt;
    groups.set(r.key, g);
  }
  return [...groups]
    .map(([key, g]) => ({ key, title: g.title, average: g.ratings.reduce((a, b) => a + b, 0) / g.ratings.length / 2, count: g.ratings.length, lastWatchedAt: g.last }))
    .sort(
      (a, b) =>
        b.average - a.average ||
        b.count - a.count ||
        b.lastWatchedAt.getTime() - a.lastWatchedAt.getTime() ||
        a.title.localeCompare(b.title, "pt-BR") ||
        a.key.localeCompare(b.key),
    )
    .slice(0, 10);
}

// ───────── Compartilhamento (PRD §14) ─────────

/** 256 bits; só o hash vai para o banco. */
export const newShareToken = () => randomBytes(32).toString("base64url");
export const hashShareToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function isShareActive(link: { revokedAt: Date | null; expiresAt: Date | null }, now = new Date()) {
  return !link.revokedAt && (!link.expiresAt || link.expiresAt > now);
}

/** Só devolve nota/comentário quando o dono marcou a opção (PRD §14.2–14.3). */
export function authorizedPersonal(
  link: { includeRating: boolean; includeReview: boolean },
  personal: { ratingHalfSteps: number | null; review: string | null } | null,
) {
  return {
    ratingHalfSteps: link.includeRating ? (personal?.ratingHalfSteps ?? null) : null,
    review: link.includeReview ? (personal?.review ?? null) : null,
  };
}

// ───────── Retrospectiva anual (PRD §13.4) ─────────

/** `minutes`: duração do filme ou do episódio; null quando o catálogo não informa. */
type Watched = Rated & { genres: string[]; minutes: number | null };

/** Números do ano no fuso do perfil. Média = todas as notas dadas no ano (filmes e episódios). */
export function yearReview(input: { movies: Watched[]; episodes: Watched[]; completedSeriesAt: Date[] }, year: number, timeZone: string) {
  const inYear = (d: Date) => localYear(d, timeZone) === year;
  const movies = input.movies.filter((m) => inYear(m.watchedAt));
  const episodes = input.episodes.filter((e) => inYear(e.watchedAt));
  const ratings = [...movies, ...episodes].map((r) => r.ratingHalfSteps).filter((h): h is number => h !== null);
  // Gênero conta uma vez por título (série com 20 episódios não pesa 20x).
  const genreCount = new Map<string, number>();
  for (const t of new Map([...movies, ...episodes].map((t) => [t.key, t])).values())
    for (const g of t.genres) genreCount.set(g, (genreCount.get(g) ?? 0) + 1);
  const topGenre = [...genreCount].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))[0]?.[0] ?? null;
  const minutes = [...movies, ...episodes].map((t) => t.minutes);
  return {
    moviesWatched: movies.length,
    seriesWatched: [...new Set(episodes.map((e) => e.key))],
    minutesWatched: minutes.reduce<number>((a, b) => a + (b ?? 0), 0),
    withoutDuration: minutes.filter((m) => m === null).length,
    episodesWatched: episodes.length,
    seriesCompleted: input.completedSeriesAt.filter(inYear).length,
    topSeries: rankYear([], input.episodes, year, timeZone)[0] ?? null,
    topGenre,
    averageRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length / 2 : null,
  };
}

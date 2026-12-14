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

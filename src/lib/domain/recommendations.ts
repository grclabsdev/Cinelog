/**
 * Recomendação pessoal (PRD §12). Entradas: SÓ histórico e preferências do próprio usuário (BR-019).
 * Funções puras: o serviço busca os dados, aqui ficam as regras.
 */

export type Seed = { key: string; title: string; genreIds: number[] }; // título com nota pessoal ≥ 4,0
export type RecCandidate = { key: string; genreIds: number[]; adult: boolean; voteAverage: number; fromSeed: string };
export type Scored<C> = C & { score: number; reason: string };

export const POSITIVE_HALF_STEPS = 8; // nota ≥ 4,0

export function rankCandidates<C extends RecCandidate>(
  candidates: C[],
  ctx: {
    seeds: Seed[];
    excludedKeys: Set<string>; // já na biblioteca (assistido, lista, acompanhando, abandonado) ou "não tenho interesse"
    blockedGenres: Set<number>;
    includedGenres: Set<number>;
    genreNames: Map<number, string>;
  },
): Scored<C>[] {
  const likedGenres = new Map<number, number>();
  for (const s of ctx.seeds) for (const g of s.genreIds) likedGenres.set(g, (likedGenres.get(g) ?? 0) + 1);
  const seedTitle = new Map(ctx.seeds.map((s) => [s.key, s.title]));

  const best = new Map<string, Scored<C>>();
  for (const c of candidates) {
    if (c.adult || ctx.excludedKeys.has(c.key) || c.genreIds.some((g) => ctx.blockedGenres.has(g))) continue;
    const genreScore = c.genreIds.reduce((s, g) => s + (likedGenres.get(g) ?? 0), 0);
    const includeBonus = c.genreIds.some((g) => ctx.includedGenres.has(g)) ? 3 : 0;
    const prev = best.get(c.key);
    // Cada semente que recomenda o mesmo título reforça o sinal.
    const score = (prev ? prev.score + 2 : 2) + (prev ? 0 : genreScore + includeBonus + c.voteAverage / 10);
    const topGenre = [...c.genreIds].sort((a, b) => (likedGenres.get(b) ?? 0) - (likedGenres.get(a) ?? 0))[0];
    const fromGenre = c.fromSeed.startsWith("genre:") ? ctx.genreNames.get(Number(c.fromSeed.slice(6))) : undefined;
    const reason =
      prev?.reason ??
      (fromGenre
        ? `Porque você gosta de ${fromGenre.toLowerCase()}`
        : seedTitle.has(c.fromSeed)
        ? `Porque você avaliou bem “${seedTitle.get(c.fromSeed)}”`
        : `Porque você avaliou bem títulos de ${ctx.genreNames.get(topGenre)?.toLowerCase() ?? "gêneros parecidos"}`);
    best.set(c.key, { ...(prev ?? c), score, reason });
  }
  return [...best.values()].sort((a, b) => b.score - a.score || b.voteAverage - a.voteAverage || a.key.localeCompare(b.key));
}

export type AvailabilityMode = "OWN_PLATFORMS_ONLY" | "ALLOW_OTHER_PLATFORMS";
type Providers = { id: number; name: string }[] | null; // null = desconhecido

/**
 * PRD §11.3: em OWN_PLATFORMS_ONLY só entra o que está comprovadamente numa plataforma do usuário —
 * disponibilidade desconhecida nunca conta como permitida.
 */
export function applyAvailability<C>(
  items: (C & { providers: Providers })[],
  mode: AvailabilityMode,
  platformIds: Set<number>,
): (C & { providers: Providers; onMyPlatforms: { id: number; name: string }[] })[] {
  return items
    .map((it) => ({ ...it, onMyPlatforms: (it.providers ?? []).filter((p) => platformIds.has(p.id)) }))
    .filter((it) => mode === "ALLOW_OTHER_PLATFORMS" || it.onMyPlatforms.length > 0);
}

export type RecFilter = { tipo?: "movie" | "tv"; genero?: number; decada?: number };

/** Filtros da tela "Para você": tipo, gênero (id TMDB) e década de lançamento (ex.: 1990). */
export function filterRecs<T extends { mediaType: "movie" | "tv"; genreIds: number[]; year: string | null }>(items: T[], f: RecFilter): T[] {
  return items.filter(
    (it) =>
      (!f.tipo || it.mediaType === f.tipo) &&
      (f.genero === undefined || it.genreIds.includes(f.genero)) &&
      (f.decada === undefined || (it.year !== null && Math.floor(Number(it.year) / 10) * 10 === f.decada)),
  );
}

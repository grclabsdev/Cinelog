import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { env } from "@/lib/env/server";

/** TMDB v3, somente servidor (PRD §7.1). Respostas cacheadas via `use cache` (PRD §7.10). */
const BASE = "https://api.themoviedb.org/3";

export class TmdbError extends Error {
  constructor(public status: number) {
    super(`TMDB respondeu ${status}`); // nunca inclui o token
  }
}

async function tmdb<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const e = env();
  const url = new URL(BASE + path);
  url.searchParams.set("language", e.TMDB_LANGUAGE);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${e.TMDB_API_READ_ACCESS_TOKEN}`, Accept: "application/json" },
  });
  if (!res.ok) throw new TmdbError(res.status);
  return res.json() as Promise<T>;
}

export type MediaKind = "movie" | "tv";
type Genre = { id: number; name: string };
type Video = { key: string; site: string; type: string; name: string; official?: boolean };
type ProviderEntry = { provider_id: number; provider_name: string; logo_path: string | null };
type RegionProviders = { link?: string; flatrate?: ProviderEntry[]; free?: ProviderEntry[]; ads?: ProviderEntry[]; rent?: ProviderEntry[]; buy?: ProviderEntry[] };
type Credits = {
  cast: { id: number; name: string; character?: string; profile_path: string | null; order?: number }[];
  crew: { id: number; name: string; job: string }[];
};

export type SearchItem = {
  id: number;
  mediaType: MediaKind;
  title: string;
  originalTitle: string;
  year: string | null;
  overview: string;
  posterPath: string | null;
  voteAverage: number;
  voteCount: number;
};

type RawResult = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  overview?: string;
  poster_path?: string | null;
  vote_average?: number;
  vote_count?: number;
  adult?: boolean;
  popularity?: number;
};

const toSearchItem = (r: RawResult, kind: MediaKind): SearchItem => ({
  id: r.id,
  mediaType: kind,
  title: r.title ?? r.name ?? "",
  originalTitle: r.original_title ?? r.original_name ?? "",
  year: (r.release_date ?? r.first_air_date ?? "").slice(0, 4) || null,
  overview: r.overview ?? "",
  posterPath: r.poster_path ?? null,
  voteAverage: r.vote_average ?? 0,
  voteCount: r.vote_count ?? 0,
});

/** Busca filmes e séries em consultas separadas: no /search/multi pessoas ocupam as vagas e buscas parciais voltam quase vazias. */
export async function searchCatalog(query: string): Promise<SearchItem[]> {
  "use cache";
  cacheLife("minutes");
  const [m, t] = await Promise.all([
    tmdb<{ results: RawResult[] }>("/search/movie", { query, include_adult: "false" }),
    tmdb<{ results: RawResult[] }>("/search/tv", { query, include_adult: "false" }),
  ]);
  const pop = new Map<string, number>();
  const items = [...m.results.map((r) => [r, "movie"] as const), ...t.results.map((r) => [r, "tv"] as const)]
    .filter(([r]) => !r.adult)
    .map(([r, kind]) => {
      pop.set(`${kind}:${r.id}`, r.popularity ?? 0);
      return toSearchItem(r, kind);
    });
  return items.sort((x, y) => pop.get(`${y.mediaType}:${y.id}`)! - pop.get(`${x.mediaType}:${x.id}`)!).slice(0, 30);
}

export type TitleDetails = {
  id: number;
  mediaType: MediaKind;
  title: string;
  originalTitle: string;
  overview: string;
  releaseDate: string | null;
  year: string | null;
  runtime: number | null;
  genres: Genre[];
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  voteCount: number;
  certification: string | null;
  status: string | null;
  directors: string[];
  cast: { id: number; name: string; character?: string }[];
  trailer: { key: string; name: string } | null;
  providers: { link: string | null; groups: { label: string; items: ProviderEntry[] }[] };
  seasons: { seasonNumber: number; name: string; episodeCount: number; airDate: string | null }[];
};

const PROVIDER_LABELS: [keyof RegionProviders, string][] = [
  ["flatrate", "Assinatura"],
  ["free", "Gratuito"],
  ["ads", "Com anúncios"],
  ["rent", "Aluguel"],
  ["buy", "Compra"],
];

type RawDetails = RawResult & {
  runtime?: number;
  episode_run_time?: number[];
  genres?: Genre[];
  backdrop_path?: string | null;
  status?: string;
  created_by?: { name: string }[];
  credits?: Credits;
  videos?: { results: Video[] };
  "watch/providers"?: { results: Record<string, RegionProviders> };
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] };
  seasons?: { season_number: number; name: string; episode_count: number; air_date: string | null }[];
};

export async function getTitleDetails(kind: MediaKind, id: number): Promise<TitleDetails> {
  "use cache";
  cacheLife("hours"); // detalhes ~24h e providers ~12h no PRD; "hours" revalida mais cedo, nunca mais tarde
  cacheTag(`tmdb:${kind}:${id}`);
  const { TMDB_REGION: region } = env();
  const extra = kind === "movie" ? "credits,videos,watch/providers,release_dates" : "credits,videos,watch/providers,content_ratings";
  const d = await tmdb<RawDetails>(`/${kind}/${id}`, { append_to_response: extra, include_video_language: "pt,en,null" });

  let overview = d.overview ?? "";
  if (!overview) {
    // Fallback en-US quando não há sinopse em português (PRD §7.1).
    overview = (await tmdb<RawDetails>(`/${kind}/${id}`, { language: "en-US" }).catch(() => null))?.overview ?? "";
  }

  const certification =
    kind === "movie"
      ? (d.release_dates?.results.find((r) => r.iso_3166_1 === region)?.release_dates.find((x) => x.certification)?.certification ?? null)
      : (d.content_ratings?.results.find((r) => r.iso_3166_1 === region)?.rating ?? null);

  const regionProviders = d["watch/providers"]?.results[region];
  const videos = d.videos?.results.filter((v) => v.site === "YouTube") ?? [];
  const trailer = videos.find((v) => v.type === "Trailer") ?? videos[0];
  const releaseDate = (d.release_date ?? d.first_air_date) || null;

  return {
    id: d.id,
    mediaType: kind,
    title: d.title ?? d.name ?? "",
    originalTitle: d.original_title ?? d.original_name ?? "",
    overview,
    releaseDate,
    year: releaseDate?.slice(0, 4) ?? null,
    runtime: d.runtime ?? d.episode_run_time?.[0] ?? null,
    genres: d.genres ?? [],
    posterPath: d.poster_path ?? null,
    backdropPath: d.backdrop_path ?? null,
    voteAverage: d.vote_average ?? 0,
    voteCount: d.vote_count ?? 0,
    certification: certification || null,
    status: d.status ?? null,
    directors:
      kind === "movie"
        ? (d.credits?.crew.filter((c) => c.job === "Director").map((c) => c.name) ?? [])
        : (d.created_by?.map((c) => c.name) ?? []),
    cast: (d.credits?.cast ?? []).slice(0, 12).map(({ id, name, character }) => ({ id, name, character })),
    trailer: trailer ? { key: trailer.key, name: trailer.name } : null,
    providers: {
      link: regionProviders?.link ?? null,
      groups: PROVIDER_LABELS.flatMap(([k, label]) => {
        const items = regionProviders?.[k];
        return Array.isArray(items) && items.length ? [{ label, items }] : [];
      }),
    },
    seasons: (d.seasons ?? []).map((s) => ({ seasonNumber: s.season_number, name: s.name, episodeCount: s.episode_count, airDate: s.air_date })),
  };
}

export type TmdbEpisode = {
  id: number;
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  overview: string;
  airDate: string | null;
  stillPath: string | null;
  voteAverage: number;
  voteCount: number;
  /** Minutos. */
  runtime: number | null;
};

export async function getSeason(tvId: number, seasonNumber: number): Promise<{ id: number; name: string; airDate: string | null; episodes: TmdbEpisode[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag(`tmdb:tv:${tvId}`);
  const s = await tmdb<{
    id: number;
    name: string;
    air_date: string | null;
    episodes: { id: number; season_number: number; episode_number: number; name: string; overview: string; air_date: string | null; still_path: string | null; vote_average: number; vote_count: number; runtime?: number | null }[];
  }>(`/tv/${tvId}/season/${seasonNumber}`);
  return {
    id: s.id,
    name: s.name,
    airDate: s.air_date,
    episodes: s.episodes.map((e) => ({
      id: e.id,
      seasonNumber: e.season_number,
      episodeNumber: e.episode_number,
      name: e.name,
      overview: e.overview,
      airDate: e.air_date || null,
      stillPath: e.still_path,
      voteAverage: e.vote_average,
      voteCount: e.vote_count,
      runtime: e.runtime ?? null,
    })),
  };
}

/** Todos os episódios (sem especiais) — usado no cálculo de progresso/próximo episódio. */
export async function getAllEpisodes(tvId: number): Promise<TmdbEpisode[]> {
  const details = await getTitleDetails("tv", tvId);
  const seasons = await Promise.all(details.seasons.filter((s) => s.seasonNumber > 0).map((s) => getSeason(tvId, s.seasonNumber)));
  return seasons.flatMap((s) => s.episodes);
}

// ───────────── Fase 4: plataformas, gêneros e recomendações ─────────────

export type Provider = { id: number; name: string; logoPath: string | null; priority: number };

/** Plataformas de streaming do TMDB numa região (filme ∪ série), na ordem de destaque do TMDB (PRD §7.9, §11.1). */
export async function getRegionProviders(region: string): Promise<Provider[]> {
  "use cache";
  cacheLife("days");
  type Raw = { results: { provider_id: number; provider_name: string; logo_path: string | null; display_priorities?: Record<string, number> }[] };
  const [m, t] = await Promise.all([
    tmdb<Raw>("/watch/providers/movie", { watch_region: region }),
    tmdb<Raw>("/watch/providers/tv", { watch_region: region }),
  ]);
  const byId = new Map<number, Provider>();
  for (const p of [...m.results, ...t.results]) {
    byId.set(p.provider_id, { id: p.provider_id, name: p.provider_name, logoPath: p.logo_path, priority: p.display_priorities?.[region] ?? 999 });
  }
  return [...byId.values()].sort((a, b) => a.priority - b.priority);
}

export async function getGenres(): Promise<Genre[]> {
  "use cache";
  cacheLife("days");
  const [m, t] = await Promise.all([tmdb<{ genres: Genre[] }>("/genre/movie/list"), tmdb<{ genres: Genre[] }>("/genre/tv/list")]);
  const byId = new Map([...m.genres, ...t.genres].map((g) => [g.id, g]));
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export type Candidate = SearchItem & { genreIds: number[]; adult: boolean };

/** Recomendações gerais do TMDB para um título-semente (fonte externa; nunca dados de outros usuários — BR-019). */
export async function getTmdbRecommendations(kind: MediaKind, id: number): Promise<Candidate[]> {
  "use cache";
  cacheLife("hours");
  const res = await tmdb<{ results: (RawResult & { genre_ids?: number[] })[] }>(`/${kind}/${id}/recommendations`);
  return res.results.map((r) => ({ ...toSearchItem(r, kind), genreIds: r.genre_ids ?? [], adult: !!r.adult }));
}

/**
 * Discover do TMDB por gêneros que o próprio usuário gosta (PRD §12.2–12.3). Com `providerIds`, só títulos
 * que o TMDB confirma nessas plataformas na região: candidatos que o modo "só minhas plataformas" aceita.
 */
export async function discoverByGenres(kind: MediaKind, genreIds: number[], region: string, providerIds: number[] = []): Promise<Candidate[]> {
  "use cache";
  cacheLife("hours");
  const res = await tmdb<{ results: (RawResult & { genre_ids?: number[] })[] }>(`/discover/${kind}`, {
    with_genres: genreIds.join("|"), // "|" = qualquer um dos gêneros
    sort_by: "popularity.desc",
    "vote_count.gte": 150,
    include_adult: "false",
    ...(providerIds.length ? { with_watch_providers: providerIds.join("|"), watch_region: region, with_watch_monetization_types: "flatrate|free|ads" } : {}),
  });
  return res.results.map((r) => ({ ...toSearchItem(r, kind), genreIds: r.genre_ids ?? [], adult: !!r.adult }));
}

/** Mais bem avaliados lançados num ano (catálogo geral, sem personalização), com mínimo de votos para não premiar nichos. */
export async function topRatedOfYear(kind: MediaKind, year: number): Promise<Candidate[]> {
  "use cache";
  cacheLife("hours");
  const res = await tmdb<{ results: (RawResult & { genre_ids?: number[] })[] }>(`/discover/${kind}`, {
    sort_by: "vote_average.desc",
    "vote_count.gte": kind === "movie" ? 200 : 100,
    include_adult: "false",
    ...(kind === "movie" ? { primary_release_year: year } : { first_air_date_year: year }),
  });
  return res.results.map((r) => ({ ...toSearchItem(r, kind), genreIds: r.genre_ids ?? [], adult: !!r.adult }));
}

/** Provedores de assinatura/grátis/anúncios de um título numa região; null = TMDB não informou (≠ indisponível). */
export async function getStreamingFor(kind: MediaKind, id: number, region: string): Promise<{ id: number; name: string }[] | null> {
  "use cache";
  cacheLife("hours");
  const res = await tmdb<{ results: Record<string, RegionProviders> }>(`/${kind}/${id}/watch/providers`);
  const r = res.results[region];
  if (!r) return null;
  const all = [...(r.flatrate ?? []), ...(r.free ?? []), ...(r.ads ?? [])];
  return [...new Map(all.map((p) => [p.provider_id, { id: p.provider_id, name: p.provider_name }])).values()];
}

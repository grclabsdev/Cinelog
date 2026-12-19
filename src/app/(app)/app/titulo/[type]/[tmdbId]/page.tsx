import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { TmdbImage } from "@/components/media/tmdb-image";
import { notFound } from "next/navigation";
import { Poster, stampFor } from "@/components/media/poster";
import { PersonalRating, TmdbRating } from "@/components/rating/stars";
import { ShareButton } from "@/features/share/share-dialog";
import { EpisodeControls, MovieActions, SeriesActions } from "@/features/library/components";
import { episodeKey, findNextEpisode } from "@/lib/domain/episodes";
import { requireActiveAccess } from "@/server/authorization/guards";
import { getSeason, getTitleDetails, type MediaKind, type TitleDetails } from "@/server/integrations/tmdb";
import { getPersonalState, seriesSummary } from "@/server/services/library";

export const metadata: Metadata = { title: "Detalhes" };

const STATUS_LABEL: Record<string, string> = {
  WATCHING: "Assistindo", PAUSED: "Pausada", COMPLETED: "Concluída", DROPPED: "Parei de assistir", WANT_TO_WATCH: "Na lista de desejos",
};

const isReleased = (airDate: string | null) => !!airDate && new Date(`${airDate}T00:00:00Z`) <= new Date();
const epCode = (s: number, e: number) => `T${s}E${String(e).padStart(2, "0")}`;
const fmtDate = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR") : null);

export default async function TitlePage({ params }: PageProps<"/app/titulo/[type]/[tmdbId]">) {
  const { type, tmdbId: rawId } = await params;
  const tmdbId = Number(rawId);
  if ((type !== "movie" && type !== "tv") || !Number.isInteger(tmdbId) || tmdbId <= 0) notFound();
  const kind = type as MediaKind;
  const user = await requireActiveAccess();

  const [details, personal] = await Promise.all([getTitleDetails(kind, tmdbId).catch(() => null), getPersonalState(user.id, kind, tmdbId)]);
  if (!details && !personal.media) notFound();

  // Catálogo fora do ar: mostra a cópia local, sem perder os registros pessoais (PRD §7.10).
  const d: Pick<TitleDetails, "title" | "originalTitle" | "overview" | "year" | "posterPath" | "backdropPath" | "genres" | "runtime" | "voteAverage" | "voteCount"> &
    Partial<TitleDetails> = details ?? {
    title: personal.media!.title,
    originalTitle: personal.media!.originalTitle ?? "",
    overview: personal.media!.overview ?? "",
    year: personal.media!.releaseDate?.slice(0, 4) ?? null,
    posterPath: personal.media!.posterPath,
    backdropPath: personal.media!.backdropPath,
    genres: (personal.media!.genres as { id: number; name: string }[]) ?? [],
    runtime: personal.media!.runtime,
    voteAverage: personal.media!.voteAverage ?? 0,
    voteCount: personal.media!.voteCount ?? 0,
  };

  const entry = personal.entry;
  const watchesByKey = new Map(personal.watches.map((w) => [episodeKey(w.episode), w]));
  const seasons =
    kind === "tv" && details
      ? await Promise.all(details.seasons.filter((s) => s.seasonNumber > 0).map((s) => getSeason(tmdbId, s.seasonNumber).catch(() => null)))
      : [];
  const summary = kind === "tv" && personal.media ? await seriesSummary(user.id, personal.media.id) : null;
  // Próximo episódio pendente: vira o atalho "Continuar" e decide qual temporada já abre expandida.
  const next = kind === "tv" ? findNextEpisode(seasons.flatMap((s) => s?.episodes ?? []), new Set(watchesByKey.keys())) : null;
  const nextEp = next?.kind === "available" ? next.episode : null;
  // Para cada episódio lançado, quantos anteriores estão sem registro (pergunta ao marcar fora de ordem).
  const releasedEps = seasons.flatMap((s) => s?.episodes ?? []).filter((e) => isReleased(e.airDate));
  const earlierUnwatched = new Map<string, number>();
  let gap = 0;
  for (const e of releasedEps) {
    earlierUnwatched.set(episodeKey(e), gap);
    if (!watchesByKey.has(episodeKey(e))) gap++;
  }
  const lastEp = releasedEps.at(-1);
  const lastReleased = gap > 0 && lastEp ? { season: lastEp.seasonNumber, episode: lastEp.episodeNumber } : null;

  return (
    <article className="mx-auto max-w-5xl space-y-8">
      <header className="relative -mx-4 -mt-[max(1.5rem,env(safe-area-inset-top))] overflow-hidden md:-mx-8 md:-mt-6">
        {d.backdropPath && (
          <TmdbImage kind="backdrop" src={d.backdropPath} alt="" fill priority sizes="100vw" className="object-cover opacity-25 grayscale-[35%]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
        <div className="relative flex flex-col gap-5 px-4 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-6 sm:flex-row md:px-8 md:pt-10">
          <Poster
            path={d.posterPath}
            title={d.title}
            priority
            sizes="(min-width: 640px) 200px, 40vw"
            className="w-32 shrink-0 sm:w-44"
            stamp={stampFor(entry?.status)}
          />
          <div className="space-y-3">
            <p className="t-label flex flex-wrap gap-x-3">
              <span>{kind === "movie" ? "Filme" : "Série"}</span>
              {d.certification && <span aria-label={`Classificação indicativa ${d.certification}`}>{d.certification}</span>}
              {entry && <span className="text-foreground">{entry.status === "WATCHED" ? "Assistido" : STATUS_LABEL[entry.status]}</span>}
            </p>
            <h1 className="text-4xl font-extrabold sm:text-5xl">{d.title}</h1>
            {d.originalTitle && d.originalTitle !== d.title && <p className="text-muted-foreground">{d.originalTitle}</p>}
            <p className="text-xs text-muted-foreground tabular-nums">
              {[d.year, d.runtime ? `${d.runtime} min` : null, d.genres.map((g) => g.name).join(", ") || null].filter(Boolean).join(" · ")}
            </p>
            {!details && <p role="status" className="text-sm text-rating">Catálogo indisponível no momento — exibindo dados salvos.</p>}
          </div>
        </div>
      </header>

      <section aria-label="Suas ações">
        {kind === "movie" ? (
          <MovieActions
            tmdbId={tmdbId}
            title={d.title}
            inWatchlist={entry?.status === "WANT_TO_WATCH"}
            record={
              entry?.status === "WATCHED"
                ? { watchedAt: entry.watchedAt?.toISOString() ?? null, ratingHalfSteps: entry.ratingHalfSteps, review: entry.review }
                : null
            }
          />
        ) : (
          <SeriesActions tmdbId={tmdbId} title={d.title} status={entry?.status ?? null} lastReleased={lastReleased} />
        )}
        {entry && personal.media && (
          <div className="mt-3">
            <ShareButton
              resourceType={kind === "movie" ? "MOVIE" : "TV"}
              resourceId={personal.media.id}
              preview={{
                title: d.title,
                ratingHalfSteps: kind === "movie" ? (entry.status === "WATCHED" ? entry.ratingHalfSteps : null) : summary?.average != null ? summary.average * 2 : null,
                review: kind === "movie" && entry.status === "WATCHED" ? entry.review : null,
              }}
            />
          </div>
        )}
        {kind === "movie" && entry?.review && (
          <figure className="mt-5 border-t border-subtle pt-4">
            <figcaption className="t-label mb-1.5">Seu comentário</figcaption>
            <blockquote className="text-sm leading-relaxed whitespace-pre-line">{entry.review}</blockquote>
          </figure>
        )}
      </section>

      <section aria-label="Avaliações" className="grid gap-x-6 sm:grid-cols-2">
        <div className="border-t border-subtle pt-4">
          <h2 className="t-label mb-1.5">Avaliação geral</h2>
          <TmdbRating average={d.voteAverage} count={d.voteCount} />
        </div>
        <div className="border-t border-subtle pt-4">
          <h2 className="t-label mb-1.5">
            {kind === "movie" ? "Sua nota" : "Sua média (episódios avaliados)"}
          </h2>
          {kind === "movie" ? (
            <PersonalRating halfSteps={entry?.status === "WATCHED" ? entry.ratingHalfSteps : null} />
          ) : (
            <div className="space-y-1">
              <PersonalRating halfSteps={summary?.average != null ? summary.average * 2 : null} emptyLabel="Sem avaliação pessoal" />
              {summary && (
                <p className="text-xs text-muted-foreground tabular-nums">
                  {summary.watchedCount} episódios assistidos · {summary.count} avaliados
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {nextEp && (
        <section aria-labelledby="continuar" className="space-y-2 border-y border-subtle py-4">
          <h2 id="continuar" className="t-label text-watched">
            {watchesByKey.size ? "Continuar" : "Começar"}
          </h2>
          <p className="font-medium">
            <span className="t-num text-sm">{epCode(nextEp.seasonNumber, nextEp.episodeNumber)}</span> {nextEp.name}
          </p>
          <EpisodeControls
            tvId={tmdbId}
            season={nextEp.seasonNumber}
            episode={nextEp.episodeNumber}
            label={`${epCode(nextEp.seasonNumber, nextEp.episodeNumber)} ${nextEp.name}`}
            released
            watch={null}
            earlierUnwatched={earlierUnwatched.get(episodeKey(nextEp)) ?? 0}
          />
        </section>
      )}


      {d.overview && (
        <section className="space-y-2">
          <h2 className="t-label">Sinopse</h2>
          <p className="max-w-prose leading-relaxed text-muted-foreground">{d.overview}</p>
        </section>
      )}

      {details && (
        <section className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            {details.directors.length > 0 && (
              <div>
                <h2 className="t-label mb-1">{kind === "movie" ? "Direção" : "Criação"}</h2>
                <p className="text-sm text-muted-foreground">{details.directors.join(", ")}</p>
              </div>
            )}
            {details.cast.length > 0 && (
              <div>
                <h2 className="t-label mb-1">Elenco</h2>
                <p className="text-sm text-muted-foreground">{details.cast.map((c) => c.name).join(", ")}</p>
              </div>
            )}
            {details.trailer && (
              <a
                className="inline-block min-h-11 py-3 text-sm text-foreground underline underline-offset-4 hover:underline"
                href={`https://www.youtube.com/watch?v=${details.trailer.key}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Assistir trailer no YouTube <ExternalLink aria-hidden className="inline size-3.5 align-[-2px]" />
              </a>
            )}
          </div>
          <div className="space-y-3">
            <h2 className="t-label mb-1">Onde assistir no Brasil</h2>
            {details.providers.groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sem disponibilidade informada pelo TMDB para o Brasil.</p>
            ) : (
              details.providers.groups.map((g) => (
                <div key={g.label}>
                  <h3 className="mb-1.5 font-sans text-xs tracking-normal text-muted-foreground normal-case">{g.label}</h3>
                  <ul className="flex flex-wrap gap-2">
                    {g.items.map((p) => (
                      <li key={p.provider_id} className="flex items-center gap-2 rounded-sm border border-subtle py-1 pr-2.5 pl-1 text-xs">
                        {p.logo_path && <TmdbImage kind="logo" src={p.logo_path} alt="" width={24} height={24} className="rounded" />}
                        {p.provider_name}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
            <p className="text-xs text-muted-foreground">Disponibilidade informada pelo TMDB (JustWatch); pode mudar.</p>
          </div>
        </section>
      )}

      {kind === "tv" && seasons.length > 0 && (
        <section className="border-b border-subtle">
          <h2 className="t-label pb-2">Temporadas e episódios</h2>
          {seasons.map((s, i) =>
            !s ? (
              <p key={i} className="text-sm text-muted-foreground">Não foi possível carregar esta temporada.</p>
            ) : (
              <details
                key={s.id}
                className="group border-t border-subtle"
                open={seasons.length === 1 || s.episodes.some((e) => e.seasonNumber === nextEp?.seasonNumber)}
              >
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3 font-medium">
                  <span>{s.name}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {s.episodes.filter((e) => watchesByKey.has(episodeKey(e))).length}/{s.episodes.length} vistos
                  </span>
                </summary>
                <ol className="divide-y divide-subtle border-t border-subtle/60">
                  {s.episodes.map((e) => {
                    const w = watchesByKey.get(episodeKey(e));
                    const label = `${epCode(e.seasonNumber, e.episodeNumber)} ${e.name}`;
                    return (
                      <li key={e.id} className="flex gap-4 py-4">
                        <div className="relative hidden aspect-video w-40 shrink-0 overflow-hidden rounded-sm bg-elevated sm:block">
                          {e.stillPath && <TmdbImage kind="still" src={e.stillPath} alt="" fill sizes="160px" className="object-cover" />}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <h3 className="font-sans text-base font-medium tracking-normal normal-case">
                            <span className="t-num text-xs text-muted-foreground">{String(e.episodeNumber).padStart(2, "0")}</span> {e.name}
                          </h3>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {[fmtDate(e.airDate), e.voteCount ? `TMDB ${e.voteAverage.toFixed(1)}` : null].filter(Boolean).join(" · ")}
                          </p>
                          {e.overview && <p className="line-clamp-3 text-sm text-muted-foreground">{e.overview}</p>}
                          {w && <PersonalRating halfSteps={w.ratingHalfSteps} emptyLabel="Assistido, sem nota" />}
                          <EpisodeControls
                            tvId={tmdbId}
                            season={e.seasonNumber}
                            episode={e.episodeNumber}
                            label={label}
                            released={isReleased(e.airDate)}
                            watch={w ? { watchedAt: w.watchedAt.toISOString(), ratingHalfSteps: w.ratingHalfSteps, review: w.review } : null}
                            earlierUnwatched={earlierUnwatched.get(episodeKey(e)) ?? 0}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </details>
            ),
          )}
        </section>
      )}
    </article>
  );
}

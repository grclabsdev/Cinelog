import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Poster } from "@/components/media/poster";
import { PersonalRating, TmdbRating } from "@/components/rating/stars";
import { Badge } from "@/components/ui/badge";
import { ShareButton } from "@/features/share/share-dialog";
import { EpisodeControls, MovieActions, SeriesActions } from "@/features/library/components";
import { episodeKey } from "@/lib/domain/episodes";
import { backdropLoader, logoLoader, stillLoader } from "@/lib/tmdb-image";
import { requireActiveAccess } from "@/server/authorization/guards";
import { getSeason, getTitleDetails, type MediaKind, type TitleDetails } from "@/server/integrations/tmdb";
import { getPersonalState, seriesSummary } from "@/server/services/library";

export const metadata: Metadata = { title: "Detalhes" };

const STATUS_LABEL: Record<string, string> = {
  WATCHING: "Assistindo", PAUSED: "Pausada", COMPLETED: "Concluída", DROPPED: "Parei de assistir", WANT_TO_WATCH: "Na lista de desejos",
};

const isReleased = (airDate: string | null) => !!airDate && new Date(`${airDate}T00:00:00Z`) <= new Date();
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

  return (
    <article className="mx-auto max-w-5xl space-y-8">
      <header className="relative -mx-4 -mt-6 overflow-hidden md:-mx-8">
        {d.backdropPath && (
          <Image loader={backdropLoader} src={d.backdropPath} alt="" fill priority sizes="100vw" className="object-cover opacity-30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
        <div className="relative flex flex-col gap-5 px-4 pt-10 pb-6 sm:flex-row md:px-8">
          <Poster path={d.posterPath} title={d.title} priority sizes="(min-width: 640px) 200px, 40vw" className="w-36 shrink-0 sm:w-48" />
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{kind === "movie" ? "Filme" : "Série"}</Badge>
              {d.certification && <Badge variant="outline" aria-label={`Classificação indicativa ${d.certification}`}>{d.certification}</Badge>}
              {entry && <Badge variant="secondary">{entry.status === "WATCHED" ? "Assistido" : STATUS_LABEL[entry.status]}</Badge>}
            </div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">{d.title}</h1>
            {d.originalTitle && d.originalTitle !== d.title && <p className="text-muted-foreground">{d.originalTitle}</p>}
            <p className="text-sm text-muted-foreground">
              {[d.year, d.runtime ? `${d.runtime} min` : null, d.genres.map((g) => g.name).join(", ") || null].filter(Boolean).join(" · ")}
            </p>
            {!details && <p role="status" className="text-sm text-rating">Catálogo indisponível no momento — exibindo dados salvos.</p>}
          </div>
        </div>
      </header>

      <section aria-label="Avaliações" className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-subtle bg-surface p-4">
          <h2 className="mb-1 text-xs font-medium text-muted-foreground uppercase">Avaliação geral</h2>
          <TmdbRating average={d.voteAverage} count={d.voteCount} />
        </div>
        <div className="rounded-xl border border-subtle bg-surface p-4">
          <h2 className="mb-1 text-xs font-medium text-muted-foreground uppercase">
            {kind === "movie" ? "Sua nota" : "Sua média (episódios avaliados)"}
          </h2>
          {kind === "movie" ? (
            <PersonalRating halfSteps={entry?.status === "WATCHED" ? entry.ratingHalfSteps : null} />
          ) : (
            <div className="space-y-1">
              <PersonalRating halfSteps={summary?.average != null ? summary.average * 2 : null} emptyLabel="Sem avaliação pessoal" />
              {summary && (
                <p className="text-xs text-muted-foreground">
                  {summary.watchedCount} episódios assistidos · {summary.count} avaliados
                </p>
              )}
            </div>
          )}
        </div>
      </section>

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
          <SeriesActions tmdbId={tmdbId} title={d.title} status={entry?.status ?? null} />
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
          <blockquote className="mt-4 rounded-xl border-l-2 border-rating bg-surface p-4 text-sm whitespace-pre-line">{entry.review}</blockquote>
        )}
      </section>

      {d.overview && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Sinopse</h2>
          <p className="leading-relaxed text-muted-foreground">{d.overview}</p>
        </section>
      )}

      {details && (
        <section className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            {details.directors.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold">{kind === "movie" ? "Direção" : "Criação"}</h2>
                <p className="text-sm text-muted-foreground">{details.directors.join(", ")}</p>
              </div>
            )}
            {details.cast.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold">Elenco</h2>
                <p className="text-sm text-muted-foreground">{details.cast.map((c) => c.name).join(", ")}</p>
              </div>
            )}
            {details.trailer && (
              <a
                className="inline-block text-sm text-watchlist underline-offset-4 hover:underline"
                href={`https://www.youtube.com/watch?v=${details.trailer.key}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Assistir trailer no YouTube ↗
              </a>
            )}
          </div>
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Onde assistir no Brasil</h2>
            {details.providers.groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sem disponibilidade informada pelo TMDB para o Brasil.</p>
            ) : (
              details.providers.groups.map((g) => (
                <div key={g.label}>
                  <h3 className="mb-1.5 text-xs text-muted-foreground">{g.label}</h3>
                  <ul className="flex flex-wrap gap-2">
                    {g.items.map((p) => (
                      <li key={p.provider_id} className="flex items-center gap-2 rounded-lg border border-subtle bg-surface py-1 pr-2.5 pl-1 text-xs">
                        {p.logo_path && <Image loader={logoLoader} src={p.logo_path} alt="" width={24} height={24} className="rounded" />}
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
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Temporadas e episódios</h2>
          {seasons.map((s, i) =>
            !s ? (
              <p key={i} className="text-sm text-muted-foreground">Não foi possível carregar esta temporada.</p>
            ) : (
              <details key={s.id} className="group rounded-xl border border-subtle bg-surface" open={i === 0 && seasons.length === 1}>
                <summary className="flex cursor-pointer items-center justify-between gap-3 p-4 font-medium">
                  <span>{s.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {s.episodes.filter((e) => watchesByKey.has(episodeKey(e))).length}/{s.episodes.length} vistos
                  </span>
                </summary>
                <ol className="divide-y divide-subtle border-t border-subtle">
                  {s.episodes.map((e) => {
                    const w = watchesByKey.get(episodeKey(e));
                    const label = `T${e.seasonNumber}E${e.episodeNumber} ${e.name}`;
                    return (
                      <li key={e.id} className="flex flex-col gap-3 p-4 sm:flex-row">
                        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-md border border-subtle bg-elevated sm:w-40">
                          {e.stillPath && <Image loader={stillLoader} src={e.stillPath} alt="" fill sizes="160px" className="object-cover" />}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <h3 className="font-medium">
                            <span className="font-mono text-xs text-muted-foreground">{e.episodeNumber}.</span> {e.name}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {[fmtDate(e.airDate), e.voteCount ? `${e.voteAverage.toFixed(1)}/10 TMDB (${e.voteCount})` : null].filter(Boolean).join(" · ")}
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

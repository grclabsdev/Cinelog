import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Ellipsis, ExternalLink, Info } from "lucide-react";
import { TmdbImage } from "@/components/media/tmdb-image";
import { notFound } from "next/navigation";
import { stampFor } from "@/components/media/poster";
import { TitleHero } from "@/components/media/title-hero";
import { SheetButton } from "@/components/ui/sheet-button";
import { Synopsis } from "@/components/media/synopsis";
import { HeroRating, PersonalRating, TmdbRating } from "@/components/rating/stars";
import { ShareButton } from "@/features/share/share-dialog";
import { SeasonEpisodes } from "@/features/library/episodes";
import { MovieActions, SeriesActions, WatchlistButton } from "@/features/library/components";
import { episodeKey, findNextEpisode, isReleased } from "@/lib/domain/episodes";
import { cn } from "@/lib/utils";
import { requireActiveAccess } from "@/server/authorization/guards";
import { getSeason, getTitleDetails, type MediaKind, type TitleDetails } from "@/server/integrations/tmdb";
import { getPersonalState, seriesSummary } from "@/server/services/library";

export const metadata: Metadata = { title: "Detalhes" };

const STATUS_LABEL: Record<string, string> = {
  WATCHING: "Assistindo", PAUSED: "Pausada", COMPLETED: "Concluída", DROPPED: "Parei de assistir", WANT_TO_WATCH: "Na lista de desejos",
};

const card = "rounded-xl glass-tile p-4";

export default async function TitlePage({ params }: PageProps<"/app/titulo/[type]/[tmdbId]">) {
  "use cache: private";
  cacheLife("app");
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
  // A temporada do próximo episódio pendente é a que já abre escolhida.
  const next = kind === "tv" ? findNextEpisode(seasons.flatMap((s) => s?.episodes ?? []), new Set(watchesByKey.keys())) : null;
  const current = next?.kind === "available" ? next.episode.seasonNumber : seasons.findLast((s) => s?.episodes.some((e) => isReleased(e)))?.episodes[0]?.seasonNumber;
  // Para cada episódio lançado, quantos anteriores estão sem registro (pergunta ao marcar fora de ordem).
  const releasedEps = seasons.flatMap((s) => s?.episodes ?? []).filter((e) => isReleased(e));
  const earlierUnwatched = new Map<string, number>();
  let gap = 0;
  for (const e of releasedEps) {
    earlierUnwatched.set(episodeKey(e), gap);
    if (!watchesByKey.has(episodeKey(e))) gap++;
  }
  const lastEp = releasedEps.at(-1);
  const lastReleased = gap > 0 && lastEp ? { season: lastEp.seasonNumber, episode: lastEp.episodeNumber } : null;

  const share = entry && personal.media && (
    <ShareButton
      resourceType={kind === "movie" ? "MOVIE" : "TV"}
      resourceId={personal.media.id}
      preview={{
        title: d.title,
        ratingHalfSteps: kind === "movie" ? (entry.status === "WATCHED" ? entry.ratingHalfSteps : null) : summary?.average != null ? summary.average * 2 : null,
        review: kind === "movie" && entry.status === "WATCHED" ? entry.review : null,
      }}
    />
  );
  const status = entry && (entry.status === "WATCHED" ? "Assistido" : STATUS_LABEL[entry.status]);

  return (
    <article className="space-y-6">
      <TitleHero
        title={d.title}
        posterPath={d.posterPath}
        art={d.backdropPath}
        stamp={stampFor(entry?.status)}
        aside={
          <div className="flex shrink-0 flex-col items-end gap-2">
            {/* No hero, e não junto dos episódios: some ao começar a série sem empurrar a lista. */}
            {kind === "tv" && (!entry || entry.status === "WANT_TO_WATCH") && <WatchlistButton kind="tv" tmdbId={tmdbId} active={!!entry} iconOnly />}
            <HeroRating average={d.voteAverage} count={d.voteCount} />
          </div>
        }
      >
        <p className="text-sm tabular-nums">{[d.year, d.runtime && kind === "movie" ? `${d.runtime} min` : null, d.genres.map((g) => g.name).join(", ")].filter(Boolean).join(" · ")}</p>
        <p className="text-sm text-muted-foreground">
          {[seasons.length ? `${seasons.length} ${seasons.length === 1 ? "temporada" : "temporadas"}` : null, status].filter(Boolean).join(" · ")}
        </p>
        {!details && <p role="status" className="text-sm text-rating">Catálogo indisponível no momento — exibindo dados salvos.</p>}
      </TitleHero>

      <div className="mx-auto max-w-3xl space-y-6">
        {d.overview && <Synopsis text={d.overview} />}

        {kind === "movie" ? (
          <>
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
            <div className="flex flex-wrap gap-2">
              <SheetButton title="Informações" sheet={<TitleInfo d={d} kind={kind} />}><Info aria-hidden /> Informações</SheetButton>
              {share}
            </div>
          </>
        ) : (
          <SeasonEpisodes
            tvId={tmdbId}
            initial={current ?? 1}
            seasons={seasons.flatMap((s) =>
              s?.episodes.length
                ? {
                    number: s.episodes[0].seasonNumber,
                    name: s.name,
                    episodes: s.episodes.map((e) => {
                      const w = watchesByKey.get(episodeKey(e));
                      return {
                        number: e.episodeNumber,
                        name: e.name,
                        stillPath: e.stillPath,
                        released: isReleased(e),
                        watch: w ? { watchedAt: w.watchedAt.toISOString(), ratingHalfSteps: w.ratingHalfSteps, review: w.review } : null,
                        earlierUnwatched: earlierUnwatched.get(episodeKey(e)) ?? 0,
                      };
                    }),
                  }
                : [],
            )}
          >
            <SheetButton
              title="Informações"
              sheet={
                <TitleInfo d={d} kind={kind}>
                  <section className={card}>
                    <h3 className="t-label mb-2">Sua média</h3>
                    <PersonalRating halfSteps={summary?.average != null ? summary.average * 2 : null} emptyLabel="Nenhum episódio avaliado" size="md" />
                    {summary && <p className="mt-1 text-xs text-muted-foreground tabular-nums">{summary.watchedCount} {summary.watchedCount === 1 ? "episódio assistido" : "episódios assistidos"} · {summary.count} com nota</p>}
                  </section>
                </TitleInfo>
              }
            >
              Informações
            </SheetButton>
            <SheetButton
              title="Opções da série"
              size="icon"
              aria-label="Opções da série"
              sheet={
                <div className="space-y-4">
                  <SeriesActions tmdbId={tmdbId} title={d.title} status={entry?.status ?? null} lastReleased={lastReleased} />
                  {share}
                </div>
              }
            >
              <Ellipsis aria-hidden />
            </SheetButton>
          </SeasonEpisodes>
        )}
        {seasons.some((s) => !s) && <p className="text-sm text-muted-foreground">Não foi possível carregar todas as temporadas agora.</p>}
      </div>
    </article>
  );
}

/** O que não é preciso para navegar: um assunto por cartão, dentro da folha "Informações". */
function TitleInfo({ d, kind, children }: { d: Pick<TitleDetails, "title" | "originalTitle" | "voteAverage" | "voteCount"> & Partial<TitleDetails>; kind: MediaKind; children?: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <section className={card}>
        <h3 className="t-label mb-2">Avaliação geral</h3>
        <TmdbRating average={d.voteAverage} count={d.voteCount} />
      </section>
      {children}
      {d.providers && (
        <section className={cn(card, "space-y-3")}>
          <h3 className="t-label">Onde assistir no Brasil</h3>
          {d.providers.groups.length === 0 && <p className="text-sm text-muted-foreground">Sem disponibilidade informada pelo TMDB para o Brasil.</p>}
          {d.providers.groups.map((g) => (
            <div key={g.label}>
              <h4 className="mb-2 font-sans text-xs tracking-normal text-muted-foreground normal-case">{g.label}</h4>
              <ul className="flex flex-wrap gap-2">
                {g.items.map((p) => (
                  <li key={p.provider_id} className="flex items-center gap-2 rounded-sm border border-subtle py-1 pr-2 pl-1 text-xs">
                    {p.logo_path && <TmdbImage kind="logo" src={p.logo_path} alt="" width={24} height={24} className="rounded" />}
                    {p.provider_name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Disponibilidade informada pelo TMDB (JustWatch); pode mudar.</p>
        </section>
      )}
      {!!d.cast?.length && (
        <section className={card}>
          <h3 className="t-label mb-2">Elenco</h3>
          <ul className="space-y-2 text-sm">
            {d.cast.map((c) => (
              <li key={c.id} className="flex justify-between gap-4">
                <span>{c.name}</span>
                <span className="text-right text-muted-foreground">{c.character}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className={card}>
        <h3 className="t-label mb-2">Ficha</h3>
        <dl className="space-y-2 text-sm *:flex *:justify-between *:gap-4 [&_dd]:text-right [&_dt]:text-muted-foreground">
          {d.originalTitle && d.originalTitle !== d.title && <div><dt>Título original</dt><dd>{d.originalTitle}</dd></div>}
          {!!d.directors?.length && <div><dt>{kind === "movie" ? "Direção" : "Criação"}</dt><dd>{d.directors.join(", ")}</dd></div>}
          <div><dt>Classificação</dt><dd>{d.certification ?? "Não informada"}</dd></div>
        </dl>
      </section>
      {d.trailer && (
        <a
          className={cn(card, "flex min-h-12 items-center justify-between text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none")}
          href={`https://www.youtube.com/watch?v=${d.trailer.key}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Assistir trailer no YouTube <ExternalLink aria-hidden className="size-4 text-muted-foreground" />
        </a>
      )}
    </div>
  );
}

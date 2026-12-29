import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { TitleHero } from "@/components/media/title-hero";
import { HeroRating } from "@/components/rating/stars";
import { EpisodePanel } from "@/features/library/episodes";
import { isReleased } from "@/lib/domain/episodes";
import { requireActiveAccess } from "@/server/authorization/guards";
import { getSeason, getTitleDetails } from "@/server/integrations/tmdb";
import { getEpisodeWatch } from "@/server/services/library";

export const metadata: Metadata = { title: "Episódio" };

const fmtDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR");

export default async function EpisodePage({ params }: PageProps<"/app/titulo/[type]/[tmdbId]/[season]/[episode]">) {
  "use cache: private";
  cacheLife("app");
  const p = await params;
  const [tvId, season, number] = [p.tmdbId, p.season, p.episode].map(Number);
  if (p.type !== "tv" || ![tvId, season, number].every(Number.isInteger) || tvId <= 0 || season < 0 || number <= 0) notFound();
  const user = await requireActiveAccess();

  const [series, details, watch] = await Promise.all([getTitleDetails("tv", tvId), getSeason(tvId, season), getEpisodeWatch(user.id, tvId, season, number)]);
  const e = details.episodes.find((x) => x.episodeNumber === number);
  if (!e) notFound();

  return (
    <article className="space-y-6">
      <TitleHero title={e.name} eyebrow={series.title} posterPath={null} art={e.stillPath ?? series.backdropPath} artKind={e.stillPath ? "still" : "backdrop"} aside={<HeroRating average={e.voteAverage} count={e.voteCount} />}>
        <p className="text-sm tabular-nums">
          {[details.name, `Episódio ${number}`, e.runtime ? `${e.runtime} min` : null].filter(Boolean).join(" · ")}
        </p>
        {e.airDate && <p className="text-sm text-muted-foreground tabular-nums">{isReleased(e) ? "Lançado em" : "Estreia em"} {fmtDate(e.airDate)}</p>}
      </TitleHero>

      <div className="mx-auto max-w-3xl space-y-6">
        {isReleased(e) ? (
          <EpisodePanel
            tvId={tvId}
            season={season}
            episode={number}
            label={e.name}
            watch={watch && { watchedAt: watch.watchedAt.toISOString(), ratingHalfSteps: watch.ratingHalfSteps, review: watch.review }}
          />
        ) : (
          <p className="rounded-xl glass-tile p-4 text-sm text-muted-foreground">Dá para marcar e avaliar depois da estreia.</p>
        )}
        <section className="rounded-xl glass-tile p-4">
          <h2 className="t-label mb-2">Sinopse</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{e.overview || "Sem sinopse em português no TMDB."}</p>
        </section>
      </div>
    </article>
  );
}

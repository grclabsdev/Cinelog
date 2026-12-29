import { ExpandLink, ExpandTarget } from "@/components/media/expand";
import { Poster } from "@/components/media/poster";
import { TmdbImage } from "@/components/media/tmdb-image";
import { PersonalRating } from "@/components/rating/stars";
import type { getYearReview } from "@/server/services/top10";

const n = (v: number, digits = 0) => v.toLocaleString("pt-BR", { maximumFractionDigits: digits });

/** Os três destaques do ano: melhor série, quantas séries e quantas horas. */
export function YearCards({ year, review }: { year: number; review: Awaited<ReturnType<typeof getYearReview>> }) {
  const { topSeries: best, series, minutesWatched, withoutDuration } = review;
  const hours = minutesWatched / 60;
  const id = `melhor-${year}`;
  return (
    <div className="grid grid-cols-2 gap-2">
      {best ? (
        <ExpandLink
          id={id}
          href={`/app/titulo/tv/${best.media.tmdbId}`}
          title={best.title}
          posterPath={best.media.posterPath}
          className="relative isolate col-span-2 flex min-h-44 items-end gap-4 overflow-hidden rounded-2xl glass-tile p-4 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-56"
        >
          {best.media.backdropPath && <TmdbImage kind="backdrop" src={best.media.backdropPath} alt="" fill sizes="(min-width: 640px) 640px, 100vw" className="-z-10 object-cover" />}
          <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/70 to-background/10" />
          <ExpandTarget id={id}>
            <Poster path={best.media.posterPath} title={best.title} sizes="96px" className="w-20 shrink-0 shadow-xl shadow-black/60 sm:w-24" />
          </ExpandTarget>
          <span className="min-w-0 space-y-1">
            <span className="t-label block text-rating">Melhor série de {year}</span>
            <span className="t-title line-clamp-2 text-2xl">{best.title}</span>
            <PersonalRating halfSteps={best.average * 2} />
          </span>
        </ExpandLink>
      ) : (
        <p className="col-span-2 rounded-2xl glass-tile p-4 text-sm text-muted-foreground">
          <span className="t-label mb-1 block text-rating">Melhor série de {year}</span>
          Dê nota a um episódio e a sua favorita do ano aparece aqui.
        </p>
      )}

      <div className="flex min-h-40 flex-col justify-between gap-4 overflow-hidden rounded-2xl glass-tile p-4">
        {/* Leque com as séries do ano; decorativo, o número diz o mesmo. */}
        <div aria-hidden className="flex h-14">
          {series.slice(0, 4).map((m) => (
            <Poster key={m.id} path={m.posterPath} title="" sizes="64px" className="h-14 w-auto shrink-0 shadow-md shadow-black/60 not-first:-ml-4" />
          ))}
        </div>
        <p>
          <span className="t-stat block text-4xl text-watched">{n(series.length)}</span>
          <span className="text-xs text-muted-foreground">{series.length === 1 ? "série assistida" : "séries assistidas"}</span>
        </p>
      </div>

      <div className="flex min-h-40 flex-col justify-between gap-4 rounded-2xl glass-tile p-4">
        <p className="text-xs text-muted-foreground">
          {hours >= 24 ? `São ${n(hours / 24, 1)} dias inteiros de tela.` : "Filmes e episódios somados."}
          {withoutDuration > 0 && ` ${n(withoutDuration)} sem duração no catálogo ${withoutDuration === 1 ? "ficou" : "ficaram"} de fora.`}
        </p>
        <p>
          <span className="t-stat block text-4xl text-watchlist">{hours > 0 && hours < 1 ? `${n(minutesWatched)} min` : `${n(hours)} h`}</span>
          <span className="text-xs text-muted-foreground">assistidas no ano</span>
        </p>
      </div>
    </div>
  );
}

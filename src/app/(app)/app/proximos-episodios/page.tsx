import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { Ficha, FichaList } from "@/components/media/ficha";
import { buttonVariants } from "@/components/ui/button";
import { EpisodeControls } from "@/features/library/components";
import { requireActiveAccess } from "@/server/authorization/guards";
import { nextEpisodes } from "@/server/services/library";

export const metadata: Metadata = { title: "Próximos episódios" };

const epCode = (s: number, e: number) => `T${s}E${String(e).padStart(2, "0")}`;
const airDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR");

export default async function ProximosEpisodios() {
  "use cache: private";
  cacheLife("app");
  const user = await requireActiveAccess();
  const list = await nextEpisodes(user.id);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Próximos" description="Onde você parou em cada série que está assistindo." />
      {list.length === 0 ? (
        <EmptyState art="refri" title="Nenhuma série em andamento" text="Marque um episódio como assistido e a série aparece aqui com o próximo da fila.">
          <Link prefetch href="/app/buscar" className={buttonVariants()}>Buscar séries</Link>
        </EmptyState>
      ) : (
        <FichaList>
          {list.map(({ media, next, progress, error }) => (
            <Ficha
              key={media.id}
              href={`/app/titulo/tv/${media.tmdbId}`}
              title={media.title}
              posterPath={media.posterPath}
              meta={progress && <><span className="t-num text-base font-semibold text-foreground">{progress.watched}/{progress.released}</span> lançados vistos</>}
            >
              {progress && (
                <div
                  role="progressbar"
                  aria-label="Episódios lançados assistidos"
                  aria-valuemin={0}
                  aria-valuemax={progress.released}
                  aria-valuenow={progress.watched}
                  className="h-0.5 bg-subtle"
                >
                  <div className="h-full bg-watched" style={{ width: `${progress.released ? (progress.watched / progress.released) * 100 : 0}%` }} />
                </div>
              )}
              {error && <p className="text-sm text-muted-foreground">Catálogo indisponível agora. Tente mais tarde.</p>}
              {next?.kind === "available" && (
                <>
                  <p className="text-sm">
                    <Link prefetch href={`/app/titulo/tv/${media.tmdbId}/${next.episode.seasonNumber}/${next.episode.episodeNumber}`} className="underline-offset-4 hover:underline">
                      <span className="t-num">{epCode(next.episode.seasonNumber, next.episode.episodeNumber)}</span> {next.episode.name}
                    </Link>
                    {next.episode.airDate && <span className="t-num text-xs text-muted-foreground"> · {airDate(next.episode.airDate)}</span>}
                  </p>
                  <EpisodeControls
                    tvId={media.tmdbId}
                    season={next.episode.seasonNumber}
                    episode={next.episode.episodeNumber}
                    label={`${media.title} ${epCode(next.episode.seasonNumber, next.episode.episodeNumber)}`}
                    released
                    watch={null}
                  />
                </>
              )}
              {next?.kind === "waiting" && (
                <p className="text-sm text-muted-foreground">
                  Aguardando o próximo episódio
                  {next.episode?.airDate && <span className="t-num"> · {airDate(next.episode.airDate)}</span>}
                </p>
              )}
              {next?.kind === "none" && <p className="text-sm text-muted-foreground">Sem próximo episódio disponível.</p>}
            </Ficha>
          ))}
        </FichaList>
      )}
    </div>
  );
}

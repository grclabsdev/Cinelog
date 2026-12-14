import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { Poster } from "@/components/media/poster";
import { buttonVariants } from "@/components/ui/button";
import { EpisodeControls } from "@/features/library/components";
import { requireActiveAccess } from "@/server/authorization/guards";
import { nextEpisodes } from "@/server/services/library";

export const metadata: Metadata = { title: "Próximos episódios" };

export default async function ProximosEpisodios() {
  const user = await requireActiveAccess();
  const list = await nextEpisodes(user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Próximos episódios" description="Onde você parou em cada série que está assistindo." />
      {list.length === 0 ? (
        <EmptyState title="Nenhuma série em andamento" text="Marque um episódio como assistido e a série aparece aqui com o próximo da fila.">
          <Link href="/app" className={buttonVariants()}>Buscar séries</Link>
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {list.map(({ media, next, progress, error }) => {
            const href = `/app/titulo/tv/${media.tmdbId}`;
            return (
              <li key={media.id} className="flex gap-4 rounded-xl border border-subtle bg-surface p-3">
                <Link href={href} className="w-20 shrink-0">
                  <Poster path={media.posterPath} title={media.title} sizes="80px" />
                </Link>
                <div className="min-w-0 flex-1 space-y-2">
                  <Link href={href} className="font-semibold hover:underline">{media.title}</Link>
                  {progress && (
                    <div className="space-y-1">
                      <div
                        role="progressbar"
                        aria-label="Episódios lançados assistidos"
                        aria-valuemin={0}
                        aria-valuemax={progress.released}
                        aria-valuenow={progress.watched}
                        className="h-1.5 overflow-hidden rounded-full bg-elevated"
                      >
                        <div className="h-full bg-watched" style={{ width: `${progress.released ? (progress.watched / progress.released) * 100 : 0}%` }} />
                      </div>
                      <p className="text-xs text-muted-foreground">{progress.watched} de {progress.released} episódios lançados</p>
                    </div>
                  )}
                  {error && <p className="text-sm text-muted-foreground">Catálogo indisponível agora. Tente mais tarde.</p>}
                  {next?.kind === "available" && (
                    <>
                      <p className="text-sm">
                        <span className="font-mono text-xs text-muted-foreground">T{next.episode.seasonNumber}E{next.episode.episodeNumber}</span>{" "}
                        {next.episode.name}
                        {next.episode.airDate && <span className="text-muted-foreground"> · {new Date(`${next.episode.airDate}T12:00:00Z`).toLocaleDateString("pt-BR")}</span>}
                      </p>
                      {next.episode.overview && <p className="line-clamp-2 text-sm text-muted-foreground">{next.episode.overview}</p>}
                      <EpisodeControls
                        tvId={media.tmdbId}
                        season={next.episode.seasonNumber}
                        episode={next.episode.episodeNumber}
                        label={`T${next.episode.seasonNumber}E${next.episode.episodeNumber} ${next.episode.name}`}
                        released
                        watch={null}
                      />
                    </>
                  )}
                  {next?.kind === "waiting" && (
                    <p className="text-sm text-muted-foreground">
                      Aguardando próximo episódio
                      {next.episode?.airDate && ` · ${new Date(`${next.episode.airDate}T12:00:00Z`).toLocaleDateString("pt-BR")}`}
                    </p>
                  )}
                  {next?.kind === "none" && <p className="text-sm text-muted-foreground">Sem próximo episódio disponível.</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

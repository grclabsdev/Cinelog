import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { Poster } from "@/components/media/poster";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { WatchlistButton } from "@/features/library/components";
import { NotInterestedButton, UndoNotInterestedButton } from "@/features/recommendations/components";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { getRecommendations } from "@/server/services/recommendations";

export const metadata: Metadata = { title: "Você pode gostar" };

export default async function Recomendacoes() {
  const user = await requireActiveAccess();
  const [result, hidden] = await Promise.all([
    getRecommendations(user.id),
    prisma.userNotInterested.findMany({ where: { userId: user.id }, include: { media: { select: { id: true, title: true } } }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Você pode gostar" description="Indicações a partir das suas notas e preferências — nunca do que outras pessoas assistem." />

      {result.state === "no-history" && (
        <EmptyState title="Ainda não dá para personalizar" text="Avalie alguns títulos com 4 estrelas ou mais para personalizar suas indicações.">
          <Link href="/app/biblioteca" className={buttonVariants()}>Ir para a biblioteca</Link>
        </EmptyState>
      )}
      {result.state === "no-platforms" && (
        <EmptyState title="Cadastre suas plataformas" text="Você pediu indicações só nas suas plataformas, mas ainda não marcou nenhuma.">
          <Link href="/app/perfil" className={buttonVariants()}>Escolher plataformas</Link>
        </EmptyState>
      )}
      {result.state === "catalog-error" && (
        <EmptyState title="Catálogo indisponível" text="Não conseguimos falar com o TMDB agora. Sua biblioteca continua acessível; tente de novo mais tarde." />
      )}
      {result.state === "ok" && result.items.length === 0 && (
        <EmptyState
          title="Nada novo por aqui"
          text={
            result.mode === "OWN_PLATFORMS_ONLY"
              ? "Não achamos indicações confirmadas nas suas plataformas. Você pode permitir outras plataformas no Perfil."
              : "Avalie mais títulos para ampliar as indicações."
          }
        />
      )}
      {result.state === "ok" && result.items.length > 0 && (
        <ul className="space-y-3">
          {result.items.map((it) => {
            const href = `/app/titulo/${it.mediaType}/${it.id}`;
            const where = it.onMyPlatforms.length ? it.onMyPlatforms : it.providers;
            return (
              <li key={it.key} className="flex gap-4 rounded-xl border border-subtle bg-surface p-3">
                <Link href={href} className="w-24 shrink-0">
                  <Poster path={it.posterPath} title={it.title} sizes="96px" />
                </Link>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={href} className="font-semibold hover:underline">{it.title}</Link>
                    <Badge variant="outline">{it.mediaType === "movie" ? "Filme" : "Série"}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {[it.year, it.genreNames.slice(0, 3).join(", ") || null, it.voteCount ? `${it.voteAverage.toFixed(1)}/10 TMDB` : null].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-sm text-foreground">{it.reason}</p>
                  {it.overview && <p className="line-clamp-2 text-sm text-muted-foreground">{it.overview}</p>}
                  <p className="text-xs text-muted-foreground">
                    {where?.length
                      ? `${it.onMyPlatforms.length ? "Nas suas plataformas" : "Disponível em"}: ${where.map((p) => p.name).join(", ")}`
                      : "Disponibilidade no Brasil não informada pelo TMDB"}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <WatchlistButton kind={it.mediaType} tmdbId={it.id} active={false} />
                    <NotInterestedButton kind={it.mediaType} tmdbId={it.id} title={it.title} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {hidden.length > 0 && (
        <details className="rounded-xl border border-subtle bg-surface">
          <summary className="cursor-pointer p-4 text-sm text-muted-foreground">Títulos ocultados ({hidden.length})</summary>
          <ul className="divide-y divide-subtle border-t border-subtle">
            {hidden.map((h) => (
              <li key={h.mediaId} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                {h.media.title}
                <UndoNotInterestedButton mediaId={h.mediaId} title={h.media.title} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

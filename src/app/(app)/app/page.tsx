import type { Metadata } from "next";
import Link from "next/link";
import { POSTER_GRID, MediaCard } from "@/components/media/media-card";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { SearchBox } from "@/features/catalog/search-box";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";

export const metadata: Metadata = { title: "Início" };

export default async function Dashboard() {
  const user = await requireActiveAccess();
  const [movies, episodes, watchlist, recent, pref] = await Promise.all([
    prisma.userMedia.count({ where: { userId: user.id, status: "WATCHED" } }),
    prisma.episodeWatch.count({ where: { userId: user.id } }),
    prisma.userMedia.count({ where: { userId: user.id, status: "WANT_TO_WATCH" } }),
    prisma.userMedia.findMany({
      where: { userId: user.id, status: { in: ["WATCHED", "WATCHING"] } },
      include: { media: true },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.userPreference.findUnique({ where: { userId: user.id }, select: { onboardingDoneAt: true } }),
  ]);
  const firstName = user.name.split(" ")[0];

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <PageHeader title={`Olá, ${firstName}`} description="O que você assistiu hoje?" />
      {!pref?.onboardingDoneAt && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-watchlist/30 bg-watchlist/10 p-4 text-sm">
          <span>Termine a configuração: plataformas, gêneros e notificações deixam as indicações com a sua cara.</span>
          <Link href="/app/configurar" className={buttonVariants({ size: "sm" })}>Continuar configuração</Link>
        </div>
      )}
      <SearchBox />
      <dl className="grid grid-cols-3 gap-3">
        {[
          { label: "Filmes vistos", value: movies, href: "/app/biblioteca?tipo=filme" },
          { label: "Episódios vistos", value: episodes, href: "/app/proximos-episodios" },
          { label: "Na lista de desejos", value: watchlist, href: "/app/lista-desejos" },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="rounded-xl border border-subtle bg-surface p-4 hover:bg-elevated">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="font-heading text-2xl font-bold">{s.value}</dd>
          </Link>
        ))}
      </dl>
      {recent.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Registrados recentemente</h2>
          <ul className={POSTER_GRID}>
            {recent.map(({ media }) => (
              <MediaCard key={media.id} href={`/app/titulo/${media.mediaType === "MOVIE" ? "movie" : "tv"}/${media.tmdbId}`} title={media.title} posterPath={media.posterPath} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

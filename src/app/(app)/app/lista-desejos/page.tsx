import type { Metadata } from "next";
import Link from "next/link";
import { FilterLinks } from "@/components/layout/filter-links";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { MediaCard, POSTER_GRID } from "@/components/media/media-card";
import { buttonVariants } from "@/components/ui/button";
import { WatchlistButton } from "@/features/library/components";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";

export const metadata: Metadata = { title: "Lista de desejos" };

export default async function ListaDesejos({ searchParams }: PageProps<"/app/lista-desejos">) {
  const user = await requireActiveAccess();
  const sp = await searchParams;
  const tipo = sp.tipo === "filme" || sp.tipo === "serie" ? sp.tipo : "todos";
  const order = sp.ordem === "antigos" ? "asc" : "desc";
  const items = await prisma.userMedia.findMany({
    where: { userId: user.id, status: "WANT_TO_WATCH", ...(tipo !== "todos" ? { media: { mediaType: tipo === "filme" ? "MOVIE" : "TV" } } : {}) },
    include: { media: true },
    orderBy: { addedToListAt: order },
  });
  const qs = (t: string, o: string) => `/app/lista-desejos?tipo=${t}&ordem=${o}`;
  const ordem = order === "asc" ? "antigos" : "recentes";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title="Lista de desejos" description="O que você quer assistir depois." />
      <div className="flex flex-wrap justify-between gap-3">
        <FilterLinks label="Tipo" current={tipo} options={[["todos", "Tudo"], ["filme", "Filmes"], ["serie", "Séries"]].map(([v, l]) => ({ value: v, label: l, href: qs(v, ordem) }))} />
        <FilterLinks label="Ordem" current={ordem} options={[["recentes", "Mais recentes"], ["antigos", "Mais antigos"]].map(([v, l]) => ({ value: v, label: l, href: qs(tipo, v) }))} />
      </div>
      {items.length === 0 ? (
        <EmptyState title="Lista vazia" text="Encontre algo que você quer ver e toque em “Quero assistir”.">
          <Link href="/app" className={buttonVariants()}>Buscar títulos</Link>
        </EmptyState>
      ) : (
        <ul className={POSTER_GRID}>
          {items.map(({ media, addedToListAt }) => {
            const kind = media.mediaType === "MOVIE" ? "movie" : "tv";
            return (
              <MediaCard
                key={media.id}
                href={`/app/titulo/${kind}/${media.tmdbId}`}
                title={media.title}
                posterPath={media.posterPath}
                meta={`${kind === "movie" ? "Filme" : "Série"}${media.releaseDate ? ` · ${media.releaseDate.slice(0, 4)}` : ""} · adicionado em ${addedToListAt?.toLocaleDateString("pt-BR") ?? "—"}`}
              >
                <WatchlistButton kind={kind} tmdbId={media.tmdbId} active />
              </MediaCard>
            );
          })}
        </ul>
      )}
    </div>
  );
}

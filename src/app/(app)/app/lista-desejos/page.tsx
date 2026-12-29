import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { FilterLinks } from "@/components/layout/filter-links";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { Ficha, FichaList } from "@/components/media/ficha";
import { buttonVariants } from "@/components/ui/button";
import { WatchlistButton } from "@/features/library/components";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";

export const metadata: Metadata = { title: "Lista de desejos" };

export default async function ListaDesejos({ searchParams }: PageProps<"/app/lista-desejos">) {
  "use cache: private";
  cacheLife("app");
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
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Quero ver" description="Para assistir depois." stat={{ value: items.length, label: items.length === 1 ? "título" : "títulos" }} />
      <div className="flex flex-wrap justify-between gap-4">
        <FilterLinks label="Tipo" current={tipo} options={[["todos", "Tudo"], ["filme", "Filmes"], ["serie", "Séries"]].map(([v, l]) => ({ value: v, label: l, href: qs(v, ordem) }))} />
        <FilterLinks label="Ordem" current={ordem} options={[["recentes", "Mais recentes"], ["antigos", "Mais antigos"]].map(([v, l]) => ({ value: v, label: l, href: qs(tipo, v) }))} />
      </div>
      {items.length === 0 ? (
        <EmptyState art="pipoca" title="Lista vazia" text="Encontre algo que você quer ver e toque em “Quero assistir”.">
          <Link prefetch href="/app/buscar" className={buttonVariants()}>Buscar títulos</Link>
        </EmptyState>
      ) : (
        <FichaList>
          {items.map(({ media, addedToListAt }) => {
            const kind = media.mediaType === "MOVIE" ? "movie" : "tv";
            return (
              <Ficha
                key={media.id}
                href={`/app/titulo/${kind}/${media.tmdbId}`}
                title={media.title}
                posterPath={media.posterPath}
                meta={[kind === "movie" ? "Filme" : "Série", media.releaseDate?.slice(0, 4), addedToListAt && `desde ${addedToListAt.toLocaleDateString("pt-BR")}`].filter(Boolean).join(" · ")}
              >
                <WatchlistButton kind={kind} tmdbId={media.tmdbId} active />
              </Ficha>
            );
          })}
        </FichaList>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { FilterLinks } from "@/components/layout/filter-links";
import { Ficha, FichaList } from "@/components/media/ficha";
import { stampFor } from "@/components/media/poster";
import { PersonalRating } from "@/components/rating/stars";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UserMediaStatus } from "@/generated/prisma/client";
import { requireActiveAccess } from "@/server/authorization/guards";
import { listLibrary } from "@/server/services/library";

export const metadata: Metadata = { title: "Biblioteca" };

const FILTERS: Record<string, { label: string; type?: "MOVIE" | "TV"; status?: UserMediaStatus }> = {
  todos: { label: "Tudo" },
  filme: { label: "Filmes", type: "MOVIE", status: "WATCHED" },
  serie: { label: "Séries", type: "TV" },
  assistindo: { label: "Assistindo", type: "TV", status: "WATCHING" },
  pausadas: { label: "Pausadas", type: "TV", status: "PAUSED" },
  concluidas: { label: "Concluídas", type: "TV", status: "COMPLETED" },
  abandonadas: { label: "Abandonadas", type: "TV", status: "DROPPED" },
};

const STATUS: Record<string, string> = { WATCHED: "Assistido", WATCHING: "Assistindo", PAUSED: "Pausada", COMPLETED: "Concluída", DROPPED: "Abandonada" };

export default async function Biblioteca({ searchParams }: PageProps<"/app/biblioteca">) {
  "use cache: private";
  cacheLife("app");
  const user = await requireActiveAccess();
  const sp = await searchParams;
  const key = typeof sp.tipo === "string" && sp.tipo in FILTERS ? sp.tipo : "todos";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const f = FILTERS[key];
  const items = await listLibrary(user.id, { type: f.type, status: f.status, q: q || undefined });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Biblioteca" description="Tudo o que você já registrou." stat={{ value: items.length, label: items.length === 1 ? "ficha" : "fichas" }}>
        <nav aria-label="Outras listas" className="flex w-full gap-4 text-sm font-medium">
          <Link prefetch href="/app/lista-desejos" className="text-watchlist hover:underline">Quero ver</Link>
          <Link prefetch href="/app/top-10" className="text-rating hover:underline">Top 10</Link>
        </nav>
      </PageHeader>
      <form role="search" className="flex gap-2">
        <input type="hidden" name="tipo" value={key} />
        <label className="sr-only" htmlFor="q">Pesquisar na biblioteca</label>
        <Input key={q} id="q" name="q" type="search" enterKeyHint="search" defaultValue={q} placeholder="Pesquisar na biblioteca…" className="flex-1" />
        <button className={buttonVariants({ variant: "outline" })}>Pesquisar</button>
      </form>
      <FilterLinks
        label="Filtrar biblioteca"
        current={key}
        options={Object.entries(FILTERS).map(([k, v]) => ({ value: k, label: v.label, href: `/app/biblioteca?tipo=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}` }))}
      />
      {items.length === 0 ? (
        <EmptyState art={q ? "pipoca" : "sala"} title={q ? "Nada encontrado" : "Sua biblioteca está vazia"} text={q ? "Tente outro termo." : "Busque um filme ou série e marque como assistido."}>
          <Link prefetch href="/app/buscar" className={buttonVariants()}>Buscar títulos</Link>
        </EmptyState>
      ) : (
        <FichaList>
          {items.map(({ media, status, ratingHalfSteps }) => {
            const movie = media.mediaType === "MOVIE";
            return (
              <Ficha
                key={media.id}
                href={`/app/titulo/${movie ? "movie" : "tv"}/${media.tmdbId}`}
                title={media.title}
                posterPath={media.posterPath}
                stamp={stampFor(status)}
                meta={[movie ? "Filme" : "Série", media.releaseDate?.slice(0, 4), STATUS[status]].filter(Boolean).join(" · ")}
              >
                {(movie || ratingHalfSteps != null) && <PersonalRating halfSteps={ratingHalfSteps} emptyLabel="Sem nota" />}
              </Ficha>
            );
          })}
        </FichaList>
      )}
    </div>
  );
}

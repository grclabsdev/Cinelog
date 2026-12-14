import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { FilterLinks } from "@/components/layout/filter-links";
import { MediaCard, POSTER_GRID } from "@/components/media/media-card";
import { PersonalRating } from "@/components/rating/stars";
import { buttonVariants } from "@/components/ui/button";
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
  const user = await requireActiveAccess();
  const sp = await searchParams;
  const key = typeof sp.tipo === "string" && sp.tipo in FILTERS ? sp.tipo : "todos";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const f = FILTERS[key];
  const items = await listLibrary(user.id, { type: f.type, status: f.status, q: q || undefined });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title="Biblioteca" description="Tudo o que você já registrou.">
        <Link href="/app/top-10" className={buttonVariants({ variant: "outline" })}>Top 10</Link>
      </PageHeader>
      <form role="search" className="flex gap-2">
        <input type="hidden" name="tipo" value={key} />
        <label className="sr-only" htmlFor="q">Pesquisar na biblioteca</label>
        <input id="q" name="q" defaultValue={q} placeholder="Pesquisar na biblioteca…" className="h-10 flex-1 rounded-lg border border-input bg-transparent px-3 text-sm dark:bg-input/30" />
        <button className={buttonVariants({ variant: "outline", className: "h-10" })}>Pesquisar</button>
      </form>
      <FilterLinks
        label="Filtrar biblioteca"
        current={key}
        options={Object.entries(FILTERS).map(([k, v]) => ({ value: k, label: v.label, href: `/app/biblioteca?tipo=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}` }))}
      />
      {items.length === 0 ? (
        <EmptyState title={q ? "Nada encontrado" : "Sua biblioteca está vazia"} text={q ? "Tente outro termo." : "Busque um filme ou série e marque como assistido."}>
          <Link href="/app" className={buttonVariants()}>Buscar títulos</Link>
        </EmptyState>
      ) : (
        <ul className={POSTER_GRID}>
          {items.map(({ media, status, ratingHalfSteps }) => (
            <MediaCard
              key={media.id}
              href={`/app/titulo/${media.mediaType === "MOVIE" ? "movie" : "tv"}/${media.tmdbId}`}
              title={media.title}
              posterPath={media.posterPath}
              meta={media.mediaType === "MOVIE" ? <PersonalRating halfSteps={ratingHalfSteps} emptyLabel="Sem nota" /> : STATUS[status]}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

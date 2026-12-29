import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/layout/page-header";
import { ExpandLink, ExpandTarget } from "@/components/media/expand";
import { Ficha, FichaList } from "@/components/media/ficha";
import { Poster, stampFor } from "@/components/media/poster";
import { Skeleton } from "@/components/ui/skeleton";
import { PersonalRating } from "@/components/rating/stars";
import { SearchBox } from "@/features/catalog/search-box";
import { EpisodeControls } from "@/features/library/components";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { nextEpisodes } from "@/server/services/library";

export const metadata: Metadata = { title: "Início" };

const STATUS: Record<string, string> = { WATCHING: "Assistindo", PAUSED: "Pausada", COMPLETED: "Concluída", DROPPED: "Abandonada" };
const DIARY = 8;
const fmtDate = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
const epCode = (s: number, e: number) => `T${s}E${String(e).padStart(2, "0")}`;

export default async function Inicio() {
  "use cache: private";
  cacheLife("app");
  const user = await requireActiveAccess();
  const diaryWhere = { userId: user.id, status: { not: "WANT_TO_WATCH" as const } };
  const [total, recent, pref] = await Promise.all([
    prisma.userMedia.count({ where: diaryWhere }),
    prisma.userMedia.findMany({ where: diaryWhere, include: { media: true }, orderBy: { updatedAt: "desc" }, take: DIARY }),
    prisma.userPreference.findUnique({ where: { userId: user.id }, select: { onboardingDoneAt: true } }),
  ]);
  const initials = user.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  return (
    <div className="mx-auto max-w-2xl">
      <header className="flex items-center justify-between gap-4 pb-6">
        <div>
          <p aria-hidden className="t-title text-3xl md:hidden">Cinelog</p>
          <h1 className="sr-only md:not-sr-only md:text-3xl md:font-extrabold">Início</h1>
          <p className="mt-2 flex items-baseline gap-2 text-sm text-muted-foreground">
            <span className="t-stat text-foreground">{total}</span> {total === 1 ? "registro" : "registros"} no diário
          </p>
        </div>
        <Link
          prefetch
          href="/app/perfil"
          aria-label={`Perfil de ${user.name}`}
          className="flex size-12 items-center justify-center rounded-full border border-subtle text-sm font-semibold hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {initials || "?"}
        </Link>
      </header>

      {!pref?.onboardingDoneAt && (
        <Link prefetch href="/app/configurar" className="mb-6 flex min-h-12 items-center justify-between gap-4 border-y border-subtle py-4 text-sm hover:text-rating">
          <span>
            <span className="font-semibold">Termine a configuração.</span> Plataformas e gêneros deixam as indicações com a sua cara.
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0" />
        </Link>
      )}

      <SearchBox />

      <Suspense fallback={<ContinuarSkeleton />}>
        <Continuar userId={user.id} />
      </Suspense>

      <section aria-labelledby="diario" className="mt-10">
        <div className="flex items-baseline justify-between pb-4">
          <h2 id="diario" className="text-2xl font-extrabold">Seu diário</h2>
          {total > DIARY && (
            <Link prefetch href="/app/biblioteca" className="t-label hover:text-foreground">Ver tudo</Link>
          )}
        </div>
        {recent.length === 0 ? (
          <EmptyState art="sala" title="A sala ainda está vazia" text="O diário começa no primeiro registro. Busque acima o último filme ou série que você viu e marque como assistido." />
        ) : (
          <FichaList>
            {recent.map(({ media, status, ratingHalfSteps, watchedAt, updatedAt }, i) => {
              const movie = media.mediaType === "MOVIE";
              return (
                <Ficha
                  key={media.id}
                  index={String(total - i).padStart(3, "0")}
                  href={`/app/titulo/${movie ? "movie" : "tv"}/${media.tmdbId}`}
                  title={media.title}
                  posterPath={media.posterPath}
                  stamp={stampFor(status)}
                  meta={[movie ? "Filme" : "Série", media.releaseDate?.slice(0, 4), fmtDate(watchedAt ?? updatedAt), !movie ? STATUS[status] : null].filter(Boolean).join(" · ")}
                >
                  {(movie || ratingHalfSteps != null) && <PersonalRating halfSteps={ratingHalfSteps} emptyLabel="Sem nota" />}
                </Ficha>
              );
            })}
          </FichaList>
        )}
      </section>

      <nav aria-label="Mais do diário" className="mt-10">
        <h2 className="t-label pb-2">Índice</h2>
        <ul className="border-t border-subtle">
          {[
            { href: "/app/proximos-episodios", label: "Próximos episódios" },
            { href: "/app/lista-desejos", label: "Quero ver" },
            { href: "/app/recomendacoes", label: "Para você" },
            { href: "/app/top-10", label: "Top 10 do ano" },
          ].map(({ href, label }) => (
            <li key={href}>
              <Link prefetch href={href} className="flex min-h-12 items-center justify-between border-b border-subtle text-sm font-medium hover:text-rating">
                {label}
                <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/** Faixa Continuar: o próximo episódio de até 3 séries em andamento. Depende do TMDB, então chega por streaming. */
async function Continuar({ userId }: { userId: string }) {
  const list = (await nextEpisodes(userId)).filter((s) => s.next?.kind === "available").slice(0, 3);
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="continuar" className="mt-8">
      <div className="flex items-baseline justify-between pb-2">
        <h2 id="continuar" className="text-xl font-extrabold text-watched">Continuar</h2>
        <Link prefetch href="/app/proximos-episodios" className="t-label hover:text-foreground">Todas</Link>
      </div>
      <ul className="border-y border-subtle">
        {list.map(({ media, next }) => {
          if (next?.kind !== "available") return null;
          const { seasonNumber: s, episodeNumber: e, name } = next.episode;
          const href = `/app/titulo/tv/${media.tmdbId}`;
          return (
            <li key={media.id} className="flex gap-4 border-b border-subtle py-4 last:border-b-0">
              <ExpandTarget id={`continuar:${href}`}>
                <ExpandLink id={`continuar:${href}`} href={href} title={media.title} posterPath={media.posterPath} tabIndex={-1} aria-hidden className="w-12 shrink-0 self-start">
                  <Poster path={media.posterPath} title={media.title} sizes="64px" />
                </ExpandLink>
              </ExpandTarget>
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <ExpandLink id={`continuar:${href}`} href={href} title={media.title} posterPath={media.posterPath} className="t-title block truncate text-lg hover:text-rating">{media.title}</ExpandLink>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="t-num text-foreground">{epCode(s, e)}</span> {name}
                  </p>
                </div>
                <EpisodeControls tvId={media.tmdbId} season={s} episode={e} label={`${media.title} ${epCode(s, e)}`} released watch={null} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ContinuarSkeleton() {
  return (
    <div aria-busy="true" aria-label="Carregando séries em andamento" className="mt-8">
      <Skeleton className="mb-4 h-3 w-24" />
      <div className="flex gap-4 border-y border-subtle py-4">
        <Skeleton className="aspect-[2/3] w-12 rounded-sm" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-10 w-40" />
        </div>
      </div>
    </div>
  );
}

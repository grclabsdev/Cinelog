import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { FilterLinks } from "@/components/layout/filter-links";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { Ficha, FichaList } from "@/components/media/ficha";
import { buttonVariants } from "@/components/ui/button";
import { WatchlistButton } from "@/features/library/components";
import { NotInterestedButton, UndoNotInterestedButton } from "@/features/recommendations/components";
import { filterRecs, type RecFilter } from "@/lib/domain/recommendations";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { getGenres } from "@/server/integrations/tmdb";
import { getRecommendations, getTopOfYear } from "@/server/services/recommendations";

export const metadata: Metadata = { title: "Para você" };

type Row = {
  key?: string;
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  posterPath: string | null;
  year: string | null;
  genreIds: number[];
  genreNames: string[];
  voteAverage: number;
  voteCount: number;
  reason?: string;
  providers?: { name: string }[] | null;
  onMyPlatforms?: { name: string }[];
};

const num = (v: string | string[] | undefined) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : undefined);

export default async function Recomendacoes({ searchParams }: PageProps<"/app/recomendacoes">) {
  "use cache: private";
  cacheLife("app");
  const user = await requireActiveAccess();
  const sp = await searchParams;
  const filter: RecFilter = {
    tipo: sp.tipo === "filme" ? "movie" : sp.tipo === "serie" ? "tv" : undefined,
    genero: num(sp.genero),
    decada: num(sp.decada),
  };
  const [result, hidden, genreList] = await Promise.all([
    getRecommendations(user.id),
    prisma.userNotInterested.findMany({ where: { userId: user.id }, include: { media: { select: { id: true, title: true } } }, orderBy: { createdAt: "desc" } }),
    getGenres().catch(() => []),
  ]);
  // Sem gosto registrado: os mais bem avaliados do ano, avisando que não é personalizado.
  const top = result.state === "no-history" ? await getTopOfYear(user.id).catch(() => null) : null;
  const base: Row[] = result.state === "ok" ? result.items : (top?.items ?? []);
  const shown = filterRecs(base, filter);

  // Opções vindas da própria lista: nenhum filtro leva a uma tela vazia por construção.
  const genreNames = new Map(genreList.map((g) => [g.id, g.name]));
  const genres = [...new Set(base.flatMap((b) => b.genreIds))].filter((g) => genreNames.has(g)).sort((a, b) => genreNames.get(a)!.localeCompare(genreNames.get(b)!, "pt-BR"));
  const decades = [...new Set(base.filter((b) => b.year).map((b) => Math.floor(Number(b.year) / 10) * 10))].sort((a, b) => b - a);
  const current = { tipo: typeof sp.tipo === "string" ? sp.tipo : "", genero: filter.genero ? String(filter.genero) : "", decada: filter.decada ? String(filter.decada) : "" };
  const href = (over: Partial<typeof current>) => {
    const q = new URLSearchParams(Object.entries({ ...current, ...over }).filter(([, v]) => v));
    return q.size ? `/app/recomendacoes?${q}` : "/app/recomendacoes";
  };
  const filtered = Boolean(current.tipo || current.genero || current.decada);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Para você" description="Indicações a partir das suas notas e preferências — nunca do que outras pessoas assistem." />

      {result.state === "no-history" && (
        <div className="space-y-4 border-y border-subtle py-4">
          <p className="text-sm">
            <span className="font-semibold">Ainda não sabemos do que você gosta.</span>{" "}
            <span className="text-muted-foreground">Dê 4 ou mais a algo que você viu, ou escolha gêneros no Perfil, e esta lista passa a ser sua.</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Link prefetch href="/app/biblioteca" className={buttonVariants({ size: "sm" })}>Avaliar o que já vi</Link>
            <Link prefetch href="/app/perfil" className={buttonVariants({ size: "sm", variant: "outline" })}>Escolher gêneros</Link>
          </div>
        </div>
      )}
      {result.state === "no-platforms" && (
        <EmptyState art="sala" title="Cadastre suas plataformas" text="Você pediu indicações só nas suas plataformas, mas ainda não marcou nenhuma.">
          <Link prefetch href="/app/perfil" className={buttonVariants()}>Escolher plataformas</Link>
        </EmptyState>
      )}
      {(result.state === "catalog-error" || (result.state === "no-history" && !top)) && (
        <EmptyState art="refri" title="Catálogo indisponível" text="Não conseguimos falar com o TMDB agora. Sua biblioteca continua acessível; tente de novo mais tarde." />
      )}
      {result.state === "ok" && result.items.length === 0 && (
        <EmptyState
          art="pipoca"
          title="Nada novo por aqui"
          text={
            result.mode === "OWN_PLATFORMS_ONLY"
              ? "Não achamos indicações confirmadas nas suas plataformas. Você pode permitir outras plataformas no Perfil."
              : "Avalie mais títulos para ampliar as indicações."
          }
        />
      )}

      {base.length > 0 && (
        <section aria-labelledby="lista" className="space-y-4">
          {top && (
            <h2 id="lista" className="text-2xl font-extrabold">
              Mais bem avaliados de <span className="t-num">{top.year}</span>
            </h2>
          )}
          {!top && <h2 id="lista" className="sr-only">Indicações</h2>}
          <div className="space-y-1">
            <FilterLinks label="Tipo" current={current.tipo || "todos"} options={[["todos", "Tudo", ""], ["filme", "Filmes", "filme"], ["serie", "Séries", "serie"]].map(([v, l, t]) => ({ value: v, label: l, href: href({ tipo: t }) }))} />
            {genres.length > 1 && (
              <FilterLinks
                label="Gênero"
                prefetch="auto"
                current={current.genero || "todos"}
                options={[{ value: "todos", label: "Todos os gêneros", href: href({ genero: "" }) }, ...genres.map((g) => ({ value: String(g), label: genreNames.get(g)!, href: href({ genero: String(g) }) }))]}
              />
            )}
            {decades.length > 1 && (
              <FilterLinks
                label="Década"
                prefetch="auto"
                current={current.decada || "todas"}
                options={[{ value: "todas", label: "Qualquer época", href: href({ decada: "" }) }, ...decades.map((d) => ({ value: String(d), label: `Anos ${d}`, href: href({ decada: String(d) }) }))]}
              />
            )}
          </div>
          {shown.length === 0 ? (
            <p className="border-y border-subtle py-6 text-sm text-muted-foreground">
              Nada com esses filtros.{" "}
              <Link prefetch href="/app/recomendacoes" className="text-foreground underline underline-offset-4">Limpar filtros</Link>
            </p>
          ) : (
            <FichaList>
              {shown.map((it) => {
                const where = it.onMyPlatforms?.length ? it.onMyPlatforms : it.providers;
                return (
                  <Ficha
                    key={it.key ?? `${it.mediaType}:${it.id}`}
                    href={`/app/titulo/${it.mediaType}/${it.id}`}
                    title={it.title}
                    posterPath={it.posterPath}
                    meta={[it.mediaType === "movie" ? "Filme" : "Série", it.year, it.genreNames.slice(0, 2).join(", ") || null, it.voteCount ? `TMDB ${it.voteAverage.toFixed(1)}` : null].filter(Boolean).join(" · ")}
                  >
                    {it.reason && <p className="text-sm">{it.reason}</p>}
                    {it.providers !== undefined && (
                      <p className="text-xs text-muted-foreground">
                        {where?.length ? `${it.onMyPlatforms?.length ? "Nas suas plataformas" : "Disponível em"}: ${where.map((p) => p.name).join(", ")}` : "Disponibilidade no Brasil não informada pelo TMDB"}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1 pt-1">
                      <WatchlistButton kind={it.mediaType} tmdbId={it.id} active={false} />
                      <NotInterestedButton kind={it.mediaType} tmdbId={it.id} title={it.title} />
                    </div>
                  </Ficha>
                );
              })}
            </FichaList>
          )}
          {filtered && shown.length > 0 && <p className="text-xs text-muted-foreground tabular-nums">{shown.length} de {base.length}</p>}
        </section>
      )}

      {hidden.length > 0 && (
        <details className="border-y border-subtle">
          <summary className="flex min-h-12 cursor-pointer items-center text-sm text-muted-foreground">
            Títulos ocultados (<span className="t-num">{hidden.length}</span>)
          </summary>
          <ul className="divide-y divide-subtle border-t border-subtle">
            {hidden.map((h) => (
              <li key={h.mediaId} className="has-data-dismissed:hidden flex items-center justify-between gap-4 py-2 text-sm">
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

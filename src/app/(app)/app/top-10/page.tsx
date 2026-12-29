import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { FilterLinks } from "@/components/layout/filter-links";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { Ficha, FichaList } from "@/components/media/ficha";
import { PersonalRating } from "@/components/rating/stars";
import { ShareButton } from "@/features/share/share-dialog";
import { LifetimeEditor } from "@/features/top10/lifetime-editor";
import { cn } from "@/lib/utils";
import { requireActiveAccess } from "@/server/authorization/guards";
import { personalRating } from "@/server/services/share";
import { availableYears, getLifetimeTop, getYearReview, getYearTop, lifetimeCandidates } from "@/server/services/top10";

export const metadata: Metadata = { title: "Top 10" };

const href = (m: { mediaType: string; tmdbId: number }) => `/app/titulo/${m.mediaType === "MOVIE" ? "movie" : "tv"}/${m.tmdbId}`;

export default async function Top10({ searchParams }: PageProps<"/app/top-10">) {
  "use cache: private";
  cacheLife("app");
  const user = await requireActiveAccess();
  const sp = await searchParams;
  const tab = sp.aba === "ano" ? "ano" : "vida";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Top 10" description="Sua lista da vida, em ordem manual, e o ranking de cada ano pelas suas notas." />
      <FilterLinks
        label="Tipo de Top 10"
        current={tab}
        options={[
          { value: "vida", label: "Da vida", href: "/app/top-10" },
          { value: "ano", label: "Do ano", href: "/app/top-10?aba=ano" },
        ]}
      />
      {tab === "vida" ? <Lifetime userId={user.id} /> : <Yearly userId={user.id} rawYear={sp.ano} />}
    </div>
  );
}

async function Lifetime({ userId }: { userId: string }) {
  const [top, candidates] = await Promise.all([getLifetimeTop(userId), lifetimeCandidates(userId)]);
  const ratings = await Promise.all(top.items.map((m) => personalRating(userId, m)));
  return (
    <section className="space-y-4">
      {top.id && top.items.length > 0 && (
        <ShareButton
          resourceType="TOP_LIFETIME"
          resourceId={top.id}
          preview={{ title: "Top 10 da vida", items: top.items.map((m, i) => ({ title: m.title, ratingHalfSteps: ratings[i]?.ratingHalfSteps ?? null })) }}
        />
      )}
      <LifetimeEditor initial={top.items} candidates={candidates} />
    </section>
  );
}

async function Yearly({ userId, rawYear }: { userId: string; rawYear: string | string[] | undefined }) {
  const { current, years } = await availableYears(userId);
  const year = years.includes(Number(rawYear)) ? Number(rawYear) : current;
  const [entries, review] = await Promise.all([getYearTop(userId, year), getYearReview(userId, year)]);
  const stats = [
    { label: "Filmes assistidos", value: review.moviesWatched },
    { label: "Episódios assistidos", value: review.episodesWatched },
    { label: "Séries concluídas", value: review.seriesCompleted },
    { label: "Média das suas notas", numeric: true, value: review.averageRating === null ? "—" : review.averageRating.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) },
    { label: "Gênero mais frequente", value: review.topGenre ?? "—" },
    { label: "Mais bem avaliado", value: review.topMedia?.title ?? "—" },
  ];
  return (
    <section className="space-y-4">
      <FilterLinks label="Ano" current={String(year)} options={years.map((y) => ({ value: String(y), label: String(y), href: `/app/top-10?aba=ano&ano=${y}` }))} />
      <section aria-label={`Retrospectiva ${year}`}>
        <h2 className="mb-4 text-2xl font-extrabold">Retrospectiva {year}</h2>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end gap-1 rounded-xl glass-tile p-4">
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className={cn("truncate", typeof s.value === "number" || s.numeric ? "t-stat" : "t-title pt-1 text-xl")}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {entries.length === 0 ? (
        <EmptyState art="sala" title={`Nada avaliado em ${year}`} text="Entram filmes e episódios assistidos neste ano (no seu fuso) e que tenham nota." />
      ) : (
        <>
          <ShareButton
            resourceType="TOP_YEARLY"
            resourceId={String(year)}
            preview={{ title: `Top 10 de ${year}`, items: entries.map((e) => ({ title: e.media.title, ratingHalfSteps: e.average * 2 })) }}
          />
          <FichaList role="list" aria-label={`Top 10 de ${year}`}>
            {entries.map((e, i) => (
              <Ficha
                key={e.key}
                index={<span className="t-stat text-2xl text-rating">{String(i + 1).padStart(2, "0")}</span>}
                href={href(e.media)}
                title={e.media.title}
                posterPath={e.media.posterPath}
                meta={e.media.mediaType === "TV" ? `Média de ${e.count} ${e.count === 1 ? "episódio avaliado" : "episódios avaliados"}` : "Filme"}
              >
                <PersonalRating halfSteps={e.average * 2} />
              </Ficha>
            ))}
          </FichaList>
        </>
      )}
    </section>
  );
}

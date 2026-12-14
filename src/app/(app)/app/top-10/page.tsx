import type { Metadata } from "next";
import Link from "next/link";
import { FilterLinks } from "@/components/layout/filter-links";
import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { Poster } from "@/components/media/poster";
import { PersonalRating } from "@/components/rating/stars";
import { ShareButton } from "@/features/share/share-dialog";
import { LifetimeEditor } from "@/features/top10/lifetime-editor";
import { requireActiveAccess } from "@/server/authorization/guards";
import { personalRating } from "@/server/services/share";
import { availableYears, getLifetimeTop, getYearTop, lifetimeCandidates } from "@/server/services/top10";

export const metadata: Metadata = { title: "Top 10" };

const href = (m: { mediaType: string; tmdbId: number }) => `/app/titulo/${m.mediaType === "MOVIE" ? "movie" : "tv"}/${m.tmdbId}`;

export default async function Top10({ searchParams }: PageProps<"/app/top-10">) {
  const user = await requireActiveAccess();
  const sp = await searchParams;
  const tab = sp.aba === "ano" ? "ano" : "vida";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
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
  const entries = await getYearTop(userId, year);
  return (
    <section className="space-y-4">
      <FilterLinks label="Ano" current={String(year)} options={years.map((y) => ({ value: String(y), label: String(y), href: `/app/top-10?aba=ano&ano=${y}` }))} />
      {entries.length === 0 ? (
        <EmptyState title={`Nada avaliado em ${year}`} text="Entram filmes e episódios assistidos neste ano (no seu fuso) e que tenham nota." />
      ) : (
        <>
          <ShareButton
            resourceType="TOP_YEARLY"
            resourceId={String(year)}
            preview={{ title: `Top 10 de ${year}`, items: entries.map((e) => ({ title: e.media.title, ratingHalfSteps: e.average * 2 })) }}
          />
          <ol className="space-y-2">
            {entries.map((e, i) => (
              <li key={e.key} className="flex items-center gap-3 rounded-xl border border-subtle bg-surface p-2">
                <span className="w-7 text-center font-heading text-xl font-bold text-rating">{i + 1}</span>
                <Poster path={e.media.posterPath} title={e.media.title} sizes="48px" className="w-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <Link href={href(e.media)} className="block truncate font-medium hover:underline">{e.media.title}</Link>
                  <PersonalRating halfSteps={e.average * 2} />
                  {e.media.mediaType === "TV" && (
                    <p className="text-xs text-muted-foreground">Média de {e.count} {e.count === 1 ? "episódio avaliado" : "episódios avaliados"} em {year}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Poster } from "@/components/media/poster";
import { Stars } from "@/components/rating/stars";
import { Badge } from "@/components/ui/badge";
import { formatRating } from "@/lib/domain/rating";
import { resolveShare } from "@/server/services/share";

const poster = (p: string | null) => (p ? [`https://image.tmdb.org/t/p/w500${p}`] : []);

/** Open Graph só com dados do catálogo: nunca nota ou comentário (PRD §14.4). */
export async function generateMetadata({ params }: PageProps<"/compartilhar/[token]">): Promise<Metadata> {
  const share = await resolveShare((await params).token);
  const robots = { index: false, follow: false };
  if (!share) return { title: "Link indisponível", robots };
  if (share.kind === "title") {
    const description = share.media.overview?.slice(0, 200) || undefined;
    return { title: share.media.title, description, robots, openGraph: { title: share.media.title, description, images: poster(share.media.posterPath) } };
  }
  return { title: share.title, robots, openGraph: { title: share.title, images: poster(share.items[0]?.media.posterPath ?? null) } };
}

function SharedRating({ halfSteps }: { halfSteps: number | null }) {
  if (halfSteps === null) return null;
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Nota de quem compartilhou: ${formatRating(halfSteps)} de 5`}>
      <Stars value={halfSteps / 2} />
      <span className="font-mono text-sm font-semibold text-rating">{formatRating(halfSteps)}</span>
    </span>
  );
}

export default async function SharedPage({ params }: PageProps<"/compartilhar/[token]">) {
  const share = await resolveShare((await params).token);

  if (!share) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold">Link indisponível</h1>
        <p className="text-muted-foreground">Este link foi revogado, expirou ou não existe.</p>
        <Link href="/" className="text-sm text-watchlist hover:underline">Conhecer o CineLog</Link>
      </div>
    );
  }

  if (share.kind === "title") {
    const m = share.media;
    return (
      <article className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-6 sm:flex-row">
        <Poster path={m.posterPath} title={m.title} priority sizes="200px" className="w-40 shrink-0 sm:w-48" />
        <div className="space-y-3">
          <Badge variant="outline">{m.mediaType === "MOVIE" ? "Filme" : "Série"}</Badge>
          <h1 className="font-heading text-3xl font-extrabold">{m.title}</h1>
          {m.releaseDate && <p className="text-sm text-muted-foreground">{m.releaseDate.slice(0, 4)}</p>}
          <SharedRating halfSteps={share.ratingHalfSteps} />
          {share.review && <blockquote className="rounded-xl border-l-2 border-rating bg-surface p-4 text-sm whitespace-pre-line">{share.review}</blockquote>}
          {m.overview && <p className="leading-relaxed text-muted-foreground">{m.overview}</p>}
        </div>
      </article>
    );
  }

  return (
    <article className="mx-auto w-full max-w-2xl space-y-5 py-6">
      <h1 className="font-heading text-3xl font-extrabold">{share.title}</h1>
      {share.items.length === 0 ? (
        <p className="text-muted-foreground">Esta lista está vazia no momento.</p>
      ) : (
        <ol className="space-y-2">
          {share.items.map((i, n) => (
            <li key={i.media.id} className="flex items-center gap-3 rounded-xl border border-subtle bg-surface p-2">
              <span className="w-7 text-center font-heading text-xl font-bold text-rating">{n + 1}</span>
              <Poster path={i.media.posterPath} title={i.media.title} sizes="56px" className="w-14 shrink-0" />
              <div className="min-w-0 space-y-1">
                <p className="truncate font-medium">{i.media.title}</p>
                <SharedRating halfSteps={i.ratingHalfSteps} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

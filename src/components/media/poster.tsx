import { Film } from "lucide-react";
import { TmdbImage } from "./tmdb-image";
import { cn } from "@/lib/utils";

const STAMPS = {
  watched: { text: "Visto", className: "border-watched text-watched" },
  watching: { text: "Em curso", className: "border-watched text-watched" },
  paused: { text: "Pausada", className: "border-muted-foreground text-muted-foreground" },
  dropped: { text: "Parei", className: "border-muted-foreground text-muted-foreground" },
  watchlist: { text: "Quero ver", className: "border-watchlist text-watchlist" },
} as const;
export type PosterStamp = keyof typeof STAMPS;

/** Carimbo do status salvo na biblioteca (UserMediaStatus). */
export function stampFor(status: string | null | undefined): PosterStamp | null {
  const map: Record<string, PosterStamp> = { WATCHED: "watched", COMPLETED: "watched", WATCHING: "watching", PAUSED: "paused", DROPPED: "dropped", WANT_TO_WATCH: "watchlist" };
  return status ? (map[status] ?? null) : null;
}

export function Poster({
  path,
  title,
  sizes = "(min-width: 1024px) 180px, 33vw",
  className,
  priority,
  stamp,
}: {
  path: string | null;
  title: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
  /** Carimbo de estado no próprio pôster; o texto também é lido por leitores de tela. */
  stamp?: PosterStamp | null;
}) {
  const s = stamp ? STAMPS[stamp] : null;
  return (
    <div className={cn("@container relative aspect-[2/3] overflow-hidden rounded-sm bg-elevated ring-1 ring-subtle ring-inset", className)}>
      {path ? (
        <TmdbImage kind="poster" src={path} alt={`Pôster de ${title}`} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 p-2 text-center text-xs text-muted-foreground">
          <Film aria-hidden className="size-6 text-decorative" />
          <span className="line-clamp-3 hidden @[6rem]:block">{title}</span>
        </div>
      )}
      {s && (
        <span
          className={cn(
            "absolute bottom-1 left-0.5 -rotate-6 rounded-[2px] whitespace-nowrap border bg-background/85 px-0.5 text-[8px] leading-[1.35] font-bold tracking-[0.05em] uppercase",
            s.className,
          )}
        >
          {s.text}
        </span>
      )}
    </div>
  );
}

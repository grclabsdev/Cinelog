import { Film } from "lucide-react";
import Image from "next/image";
import { posterLoader } from "@/lib/tmdb-image";
import { cn } from "@/lib/utils";

export function Poster({
  path,
  title,
  sizes = "(min-width: 1024px) 180px, 33vw",
  className,
  priority,
}: {
  path: string | null;
  title: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative aspect-[2/3] overflow-hidden rounded-lg border border-subtle bg-elevated", className)}>
      {path ? (
        <Image loader={posterLoader} src={path} alt={`Pôster de ${title}`} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 p-2 text-center text-xs text-muted-foreground">
          <Film aria-hidden className="size-6 text-decorative" />
          <span className="line-clamp-3">{title}</span>
        </div>
      )}
    </div>
  );
}

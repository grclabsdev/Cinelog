"use client";

import { useExpandPreview } from "@/components/media/expand";
import { TitleHero } from "@/components/media/title-hero";
import { Skeleton } from "@/components/ui/skeleton";

/** Já abre com o pôster e o título do item tocado; o resto entra quando o servidor responde. */
export default function Loading() {
  const preview = useExpandPreview();
  return (
    <div aria-busy="true" aria-label="Carregando título" className="space-y-8">
      <TitleHero title={preview?.title ?? ""} posterPath={preview?.posterPath ?? null}>
        {!preview && <Skeleton className="h-10 w-3/4" />}
        <Skeleton className="h-4 w-1/2" />
      </TitleHero>
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex gap-2">
          <Skeleton className="h-12 w-48" />
          <Skeleton className="h-12 w-36" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

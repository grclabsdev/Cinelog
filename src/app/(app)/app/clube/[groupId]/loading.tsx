"use client";

import { ExpandTarget, useExpandPreview } from "@/components/media/expand";
import { Skeleton } from "@/components/ui/skeleton";

/** Já abre com o nome do grupo tocado. */
export default function Loading() {
  const preview = useExpandPreview();
  return (
    <div aria-busy="true" aria-label="Carregando grupo" className="mx-auto max-w-2xl space-y-10">
      <ExpandTarget>
        <header className="space-y-4">
          {preview ? <h1 className="text-4xl font-extrabold">{preview.title}</h1> : <Skeleton className="h-10 w-2/3" />}
          <Skeleton className="h-8 w-40" />
        </header>
      </ExpandTarget>
      <div className="grid grid-cols-3 gap-4 sm:grid-cols-4">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="aspect-[2/3] w-full rounded-sm" />
        ))}
      </div>
    </div>
  );
}

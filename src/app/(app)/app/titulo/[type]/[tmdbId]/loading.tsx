import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto no formato da página do título: pôster, título, ações e lista de episódios. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Carregando título" className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-col gap-6 sm:flex-row">
        <Skeleton className="aspect-[2/3] w-32 rounded-sm sm:w-44" />
        <div className="flex-1 space-y-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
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
  );
}

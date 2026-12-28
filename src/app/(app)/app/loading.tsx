import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Carregando" className="mx-auto max-w-2xl">
      <Skeleton className="mb-6 h-10 w-48" />
      <ul className="border-t border-subtle">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex gap-4 border-b border-subtle py-4">
            <Skeleton className="aspect-[2/3] w-14 rounded-sm" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const PATIENCE_MS = 300;
const GIVE_UP_MS = 20_000;

/** Rede lenta e página ainda não pré-carregada: em vez de a tela antiga parecer travada, o toque já leva a um esqueleto. */
export function SlowNavigation() {
  return (
    <Suspense>
      <Waiting />
    </Suspense>
  );
}

function Waiting() {
  const path = usePathname();
  const [from, setFrom] = useState<string | null>(null);
  useEffect(() => {
    let show: ReturnType<typeof setTimeout>;
    let hide: ReturnType<typeof setTimeout>;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]:not([data-back])");
      if (!a || a.target || a.origin !== location.origin || a.pathname === path || e.metaKey || e.ctrlKey || e.shiftKey) return;
      clearTimeout(show);
      clearTimeout(hide);
      show = setTimeout(() => setFrom(path), PATIENCE_MS);
      hide = setTimeout(() => setFrom(null), GIVE_UP_MS);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      clearTimeout(show);
      clearTimeout(hide);
      setFrom(null); // chegou: sem isto o esqueleto reapareceria ao voltar para a página de origem
    };
  }, [path]);
  if (from !== path) return null; // já chegou
  return (
    <div role="status" aria-label="Carregando página" className="fixed inset-0 z-20 space-y-6 bg-background px-4 pt-[calc(4.5rem+var(--safe-top))] md:left-[calc(14rem+var(--safe-left))] md:px-8">
      <Skeleton className="h-9 w-48" />
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-20 w-14 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense } from "react";
import { parentPath } from "@/lib/navigation";

/** `home`: a raiz da área, única página sem o botão. */
export function BackButton({ home }: { home: string }) {
  // usePathname só existe em tempo de requisição nas rotas com parâmetro.
  return (
    <Suspense>
      <Back home={home} />
    </Suspense>
  );
}

function Back({ home }: { home: string }) {
  const path = usePathname();
  const router = useRouter();
  if (path === home) return null;
  return (
    <Link
      href={parentPath(path, home)}
      aria-label="Voltar"
      data-back
      className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border glass transition-transform hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:scale-[0.96]"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        // Volta no histórico (preserva rolagem e filtros). Quem chegou por link direto sobe para a página-mãe.
        const nav = (window as { navigation?: { canGoBack: boolean } }).navigation;
        if (nav ? !nav.canGoBack : history.length <= 1) return;
        e.preventDefault();
        router.back();
      }}
    >
      <ArrowLeft aria-hidden className="size-5" />
    </Link>
  );
}

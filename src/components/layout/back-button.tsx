"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useLayoutEffect, useRef } from "react";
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
  // O React não anima voltas no histórico; a página de trás entra pela esquerda aqui.
  const backAt = useRef(0);
  useLayoutEffect(() => {
    if (Date.now() - backAt.current > 1500 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    backAt.current = 0;
    document
      .querySelector("[data-rubber-band]")
      ?.animate([{ transform: "translateX(-25vw)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [path]);
  if (path === home) return null;
  return (
    <Link
      href={parentPath(path, home)}
      aria-label="Voltar"
      data-back
      transitionTypes={["tab-prev"]}
      // 36px à vista, 48px de área de toque. Com o topo desfocado visível, perde o próprio vidro: não se empilha vidro sobre vidro.
      style={{ viewTransitionName: "app-voltar" }}
      className="vt-fixed relative inline-flex size-9 shrink-0 items-center justify-center rounded-full border glass transition-[scale,border-color] after:absolute after:-inset-1.5 hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:scale-[0.92] peer-data-visible:border-transparent peer-data-visible:bg-transparent peer-data-visible:backdrop-filter-none"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        // Volta no histórico (preserva rolagem e filtros). Quem chegou por link direto sobe para a página-mãe.
        const nav = (window as { navigation?: { canGoBack: boolean } }).navigation;
        if (nav ? !nav.canGoBack : history.length <= 1) return;
        e.preventDefault();
        backAt.current = Date.now();
        router.back();
      }}
    >
      <ChevronLeft aria-hidden className="size-5 -translate-x-px" />
    </Link>
  );
}

"use client";

import { useEffect, useState } from "react";
import { TmdbImage } from "@/components/media/tmdb-image";
import { cn } from "@/lib/utils";

type Page = { title: string; poster: string | null; visible: boolean };

/**
 * Quando o título da página sai de vista ao rolar, ele reaparece pequeno no topo, sobre um desfoque que se desfaz no
 * conteúdo. Lê o próprio `h1` (com `data-poster` nos títulos): nenhuma página precisa repetir o nome aqui.
 */
export function TopBar() {
  const [page, setPage] = useState<Page>({ title: "", poster: null, visible: false });
  useEffect(() => {
    const update = () => {
      // A página anterior fica escondida no DOM: vale o h1 que está de fato na tela.
      const h1 = [...document.querySelectorAll<HTMLElement>("#conteudo h1")].find((h) => h.getClientRects().length);
      const visible = !!h1 && window.scrollY > 0 && h1.getBoundingClientRect().bottom < 56;
      const title = h1?.textContent ?? "";
      const poster = h1?.dataset.poster ?? null;
      setPage((p) => (!visible ? (p.visible ? { ...p, visible } : p) : p.visible && p.title === title ? p : { title, poster, visible }));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <div
      aria-hidden // repete o h1, que continua na página
      data-visible={page.visible || undefined}
      className="group/topo peer absolute -top-[calc(0.5rem+var(--safe-top))] -right-[calc(1rem+var(--safe-right))] -left-[calc(1rem+var(--safe-left))] h-[calc(3.25rem+var(--safe-top))] md:-right-[calc(2rem+var(--safe-right))] md:-left-8"
    >
      {/* Nomes nas peças, e não no pai: um pai com view-transition-name isola o desfoque do que está atrás. */}
      <div style={{ viewTransitionName: "app-topo" }} className="vt-fixed absolute inset-x-0 top-0 -bottom-5 bg-linear-to-b from-background/90 via-background/70 to-transparent mask-b-from-60% opacity-0 backdrop-blur-xl transition-opacity duration-200 group-data-visible/topo:opacity-100" />
      <div
        style={{ viewTransitionName: "app-titulo" }}
        className={cn(
          "vt-fixed absolute inset-x-16 bottom-2 flex h-9 translate-y-2 items-center justify-center gap-2 opacity-0 transition-[opacity,translate] duration-300 ease-spring",
          "group-data-visible/topo:translate-y-0 group-data-visible/topo:opacity-100",
        )}
      >
        {page.poster && (
          <span className="relative h-8 w-[1.375rem] shrink-0 overflow-hidden rounded-[3px]">
            <TmdbImage kind="poster" src={page.poster} alt="" fill sizes="64px" className="object-cover" />
          </span>
        )}
        <span className="truncate text-sm font-semibold">{page.title}</span>
      </div>
    </div>
  );
}

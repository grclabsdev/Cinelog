"use client";

import { useReducer } from "react";
import { AppBottomNav, AppSidebar } from "./app-nav";
import { BackButton } from "./back-button";
import { RubberBand } from "./rubber-band";
import { SlowNavigation } from "./slow-navigation";
import { TopBar } from "./top-bar";

/** Moldura das telas logadas. Trocar a chave remonta a página inteira: buscas, filtros abertos e formulários voltam ao início. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [version, reset] = useReducer((n: number) => n + 1, 0);
  return (
    <div className="flex min-h-dvh">
      {/* Véu sob a barra de status do celular: sem ele, o conteúdo rolado se mistura ao relógio. Altura zero sem recorte. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-20 h-[calc(var(--safe-top)*1.5)] bg-linear-to-b from-background/90 via-background/60 to-transparent" />
      <AppSidebar onReset={reset} />
      <main id="conteudo" className="min-w-0 flex-1 pt-[calc(1rem+var(--safe-top))] pr-[calc(1rem+var(--safe-right))] pb-[calc(7rem+var(--safe-bottom))] pl-[calc(1rem+var(--safe-left))] md:pt-[calc(1.5rem+var(--safe-top))] md:pr-[calc(2rem+var(--safe-right))] md:pb-[calc(2.5rem+var(--safe-bottom))] md:pl-8">
        {/* Preso no topo ao rolar; no detalhe do título, o hero sobe por baixo dele com margem negativa. */}
        <div className="pointer-events-none sticky top-[calc(0.5rem+var(--safe-top))] z-30 *:data-back:pointer-events-auto has-data-back:mb-4">
          <TopBar />
          <BackButton home="/app" />
        </div>
        <SlowNavigation />
        <RubberBand key={version}>{children}</RubberBand>
      </main>
      <AppBottomNav onReset={reset} />
    </div>
  );
}

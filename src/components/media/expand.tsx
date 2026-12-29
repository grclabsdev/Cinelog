"use client";

import Link from "next/link";
import { useSyncExternalStore, ViewTransition } from "react";
import type {} from "react/experimental"; // tipos de ViewTransition

const EXPAND = ["expand"]; // ver template.tsx

type Preview = { title: string; posterPath?: string | null };

// Só um elemento por vez leva o nome da transição: o último tocado. Nomes repetidos na tela cancelariam a animação.
let activeId: string | null = null;
let preview: Preview | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const none = () => null;

/** Todo clique começa sem prévia; só ExpandLink define uma (ver PressPulse). */
export const clearPreview = () => {
  preview = null;
};
/** O que o link tocado já sabe do destino: a tela de carregamento mostra isso no lugar do esqueleto. */
export const useExpandPreview = () => useSyncExternalStore(subscribe, () => preview, none);

/** Elemento que se expande até o destino (na página de destino, `<ExpandTarget>` sem `id`). */
export function ExpandTarget({ id, children }: { id?: string; children: React.ReactNode }) {
  const current = useSyncExternalStore(subscribe, () => activeId, none);
  return (
    <ViewTransition name={!id || current === id ? "expand" : undefined} share="expand" default="none">
      {children}
    </ViewTransition>
  );
}

/** Link que expande o `ExpandTarget` de mesmo `id`. */
export function ExpandLink({ id, title, posterPath, ...props }: { id: string } & Preview & Omit<React.ComponentProps<typeof Link>, "id" | "title" | "onClick">) {
  return (
    <Link
      transitionTypes={EXPAND}
      prefetch // título ou grupo à vista na tela já chega carregado ao toque
      {...props}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        activeId = id;
        preview = { title, posterPath };
        listeners.forEach((fn) => fn());
      }}
    />
  );
}

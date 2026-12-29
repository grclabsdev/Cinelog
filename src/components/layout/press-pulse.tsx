"use client";

import { useEffect } from "react";
import { clearPreview } from "@/components/media/expand";

const TARGETS = 'button, [role="button"], [role="menuitem"], [class*="group/button"], nav a';

/** Retângulo do último controle tocado: de onde o próximo diálogo se expande. */
let origin: DOMRect | null = null;
export const pressOrigin = () => origin;

/**
 * Pulso de confirmação em todo botão do app. Um único ouvinte cobre botões, links com cara de botão e abas,
 * inclusive os renderizados no servidor. Teclado também gera clique, então também pulsa.
 */
export function PressPulse() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      clearPreview();
      const el = (e.target as Element).closest?.<HTMLElement>(TARGETS);
      if (!el) return;
      origin = el.getBoundingClientRect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      el.animate(
        [
          { scale: "0.96", boxShadow: "0 0 0 0 color-mix(in srgb, currentColor 40%, transparent)" },
          { scale: "1.04", offset: 0.45 },
          { scale: "1", boxShadow: "0 0 0 12px transparent" },
        ],
        { duration: 320, easing: "ease-out" },
      );
    };
    // Captura: o retângulo é lido antes de o clique mudar a tela, mesmo se alguém parar a propagação.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}

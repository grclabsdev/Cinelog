"use client";

import { useEffect, useRef } from "react";
import { rubberBand } from "@/lib/navigation";

/** No topo da página, puxar estica o conteúdo com resistência; ao soltar, ele sobe de volta com uma mola. */
export function RubberBand({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current!;
    let start: { x: number; y: number } | null = null;
    let pull = 0;

    const onStart = (e: TouchEvent) => {
      start = window.scrollY <= 0 && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const dy = e.touches[0].clientY - start.y;
      // Gesto horizontal (filtros, carrossel) ou para cima: é rolagem normal.
      if (!pull && (dy <= 0 || Math.abs(e.touches[0].clientX - start.x) > dy)) {
        start = null;
        return;
      }
      if (e.cancelable) e.preventDefault();
      pull = rubberBand(dy, window.innerHeight / 3);
      el.style.transform = `translateY(${pull}px)`;
    };
    const onEnd = () => {
      start = null;
      if (!pull) return;
      el.style.transform = "";
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduce) el.animate([{ transform: `translateY(${pull}px)` }, { transform: "translateY(0)" }], { duration: 480, easing: "cubic-bezier(0.22, 1.2, 0.36, 1)" });
      pull = 0;
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false }); // precisa de preventDefault para segurar a rolagem nativa
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  return (
    <div ref={ref} data-rubber-band>
      {children}
    </div>
  );
}

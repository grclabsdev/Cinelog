"use client";

import { useEffect } from "react";

/**
 * Só em dev: remove service workers e caches de sessões anteriores. O Turbopack reusa nomes de chunk,
 * e um SW antigo com cache-first em /_next/static/ serviria JavaScript desatualizado.
 */
export function DevSwCleanup() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.getRegistrations().then(async (regs) => {
      if (regs.length === 0) return;
      await Promise.all(regs.map((r) => r.unregister()));
      await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
      location.reload();
    });
  }, []);
  return null;
}

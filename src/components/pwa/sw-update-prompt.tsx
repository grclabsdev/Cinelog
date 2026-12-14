"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/** Avisa quando há nova versão do app; só troca o SW quando o usuário pedir (sem perder o que está digitando). */
export function SwUpdatePrompt() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let reloading = false;
    const onControllerChange = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const offer = (worker: ServiceWorker) =>
      toast("Nova versão do CineLog disponível", {
        duration: Infinity,
        action: { label: "Atualizar", onClick: () => worker.postMessage({ type: "SKIP_WAITING" }) },
      });

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const next = reg.installing;
        next?.addEventListener("statechange", () => {
          if (next.state === "installed" && navigator.serviceWorker.controller) offer(next);
        });
      });
    });
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
  }, []);
  return null;
}

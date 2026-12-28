"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { isNextControlFlow } from "@/lib/utils";

export type ActionResult = { ok: true } | { ok: false; error?: string };

/**
 * Ações com resposta otimista (limiar de Doherty: a tela reage em menos de 400 ms). Com `optimistic`, o estado e o aviso de
 * sucesso aparecem no toque, antes do servidor. Se ele falhar, o React descarta o estado otimista, o aviso de sucesso
 * some e um alerta explica o que houve.
 */
export function useAction() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (
    fn: () => Promise<ActionResult | void>,
    { success, optimistic, after, onError }: { success?: string; optimistic?: () => void; after?: () => void; onError?: () => void } = {},
  ) => {
    const early = optimistic && success ? toast.success(success) : null;
    start(async () => {
      optimistic?.();
      const res = await fn().catch((e): ActionResult => {
        if (isNextControlFlow(e)) throw e;
        return { ok: false, error: "Sem conexão com o servidor. Nada foi salvo; tente de novo." };
      });
      if (res && !res.ok) {
        if (early) toast.dismiss(early);
        toast.error(res.error ?? "Algo deu errado. Tente novamente.");
        onError?.();
        return;
      }
      if (success && !early) toast.success(success);
      after?.();
      router.refresh();
    });
  };
  return { pending, run };
}

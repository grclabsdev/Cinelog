"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { SubmitStatus } from "@/components/ui/submit-button";
import { isNextControlFlow } from "@/lib/utils";

export type ActionResult = { ok: true } | { ok: false; error?: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Tempo para ler a mensagem de sucesso antes de o diálogo fechar. */
const HOLD_MS = 1200;

/**
 * Ações com resposta otimista (limiar de Doherty: a tela reage em menos de 400 ms). Com `optimistic`, o estado e o aviso de
 * sucesso aparecem no toque, antes do servidor. Se ele falhar, o React descarta o estado otimista, o aviso de sucesso
 * some e um alerta explica o que houve.
 *
 * Quando a resposta do servidor é indispensável, use `hold` com `SubmitButton status={status}`: o sucesso aparece no
 * próprio botão, fica na tela por um instante e só então `after` (fechar) ou o redirecionamento acontecem.
 */
export function useAction() {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const router = useRouter();
  const run = (
    fn: () => Promise<ActionResult | void>,
    { success, optimistic, hold, after, onError }: { success?: string; optimistic?: () => void; hold?: boolean | (() => boolean); after?: () => void; onError?: () => void } = {},
  ) => {
    const early = optimistic && success ? toast.success(success) : null;
    setDone(false);
    start(async () => {
      optimistic?.();
      // A tela nova só entra quando esta função termina: o sucesso dá para ver mesmo se o botão deixar de existir nela.
      const celebrate = async () => {
        setDone(true);
        await wait(HOLD_MS);
      };
      const res = await fn().catch(async (e): Promise<ActionResult> => {
        if (isNextControlFlow(e)) {
          if (hold === true) await celebrate();
          throw e;
        }
        return { ok: false, error: "Sem conexão com o servidor. Nada foi salvo; tente de novo." };
      });
      if (res && !res.ok) {
        if (early) toast.dismiss(early);
        toast.error(res.error ?? "Algo deu errado. Tente novamente.");
        onError?.();
        return;
      }
      const held = typeof hold === "function" ? hold() : hold;
      if (held) await celebrate();
      else if (success && !early) toast.success(success);
      after?.();
      if (held) await wait(200); // saída do diálogo
      router.refresh();
    });
  };
  const status: SubmitStatus = !pending ? undefined : done ? "done" : "pending";
  return { pending, status, run };
}

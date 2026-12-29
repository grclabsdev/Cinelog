"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { SubmitStatus } from "@/components/ui/submit-button";
import { untilLeaving } from "@/lib/leaving";
import { isNextControlFlow } from "@/lib/utils";

export type ActionResult = { ok: true } | { ok: false; error?: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Tempo para ler a mensagem de sucesso antes de o diálogo fechar. */
const HOLD_MS = 1200;
/** Depois disso o botão volta a funcionar, mesmo sem resposta. */
const TIMEOUT_MS = 20_000;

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
    { success, optimistic, hold, after, onError }: { success?: string; optimistic?: () => void; hold?: boolean; after?: () => void; onError?: () => void } = {},
  ) => {
    const early = optimistic && success ? toast.success(success) : null;
    setDone(false);
    const work = async () => {
      optimistic?.();
      // A tela nova só entra quando esta função termina: o sucesso dá para ver mesmo se o botão deixar de existir nela.
      const celebrate = async () => {
        setDone(true);
        await wait(HOLD_MS);
      };
      const slow = wait(TIMEOUT_MS).then((): ActionResult => ({ ok: false, error: "O servidor demorou para responder. Confira se foi salvo antes de tentar de novo." }));
      const res = await Promise.race([fn(), slow]).catch(async (e): Promise<ActionResult> => {
        if (isNextControlFlow(e)) {
          if (hold) await celebrate();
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
      if (hold) await celebrate();
      else if (success && !early) toast.success(success);
      after?.();
      if (hold) await wait(200); // saída do diálogo
      router.refresh();
    };
    start(() => untilLeaving(work()));
  };
  const status: SubmitStatus = !pending ? undefined : done ? "done" : "pending";
  return { pending, status, run };
}

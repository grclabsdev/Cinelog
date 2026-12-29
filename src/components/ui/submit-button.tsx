"use client";

import { Check, Loader2 } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type SubmitStatus = "pending" | "done" | undefined;

/**
 * Botão de ação que precisa esperar o servidor: recolhe até virar só o ícone de carregamento e, quando dá certo,
 * fica verde com um check e a mensagem ao lado. Se falhar, volta a ser o botão inteiro. Use com `useAction` e `hold`.
 */
export function SubmitButton({ status, message, className, children, onClick, type = "button", ...props }: React.ComponentProps<typeof Button> & { status: SubmitStatus; message?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const width = useRef(0);
  const busy = !!status;

  useLayoutEffect(() => {
    const el = ref.current!;
    const from = width.current;
    const to = el.offsetWidth;
    width.current = to;
    if (!from || from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [busy]);

  return (
    <>
      <Button
        {...props}
        ref={ref}
        // Durante a espera o botão segue focável, mas não envia de novo.
        type={busy ? "button" : type}
        onClick={busy ? undefined : onClick}
        data-status={status}
        aria-busy={status === "pending" || undefined}
        aria-label={status === "pending" ? "Aguarde" : status === "done" ? (message ?? "Pronto") : props["aria-label"]}
        className={cn(className, "overflow-hidden", busy && "aspect-square w-auto! flex-none! cursor-default self-center rounded-full px-0!", status === "done" && "border-transparent! bg-watched! text-background!")}
      >
        {status === "pending" ? (
          <Loader2 aria-hidden className="size-5 animate-spin" />
        ) : status === "done" ? (
          <Check aria-hidden strokeWidth={3} className="size-5 animate-in duration-300 zoom-in-50" />
        ) : (
          children
        )}
      </Button>
      {status === "done" && message && (
        <p role="status" data-submit-message className="flex animate-in items-center self-center text-sm font-medium text-watched duration-300 fade-in-0">
          {message}
        </p>
      )}
    </>
  );
}

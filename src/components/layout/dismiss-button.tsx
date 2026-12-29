"use client";

import { useOptimistic } from "react";
import { Button } from "@/components/ui/button";
import { type ActionResult, useAction } from "@/lib/use-action";

/** Botão que tira a própria linha da lista na hora. A linha (`li`) precisa de `has-data-dismissed:hidden`; se o servidor falhar, ela volta. */
export function DismissButton({
  action,
  success,
  ...props
}: { action: () => Promise<ActionResult | void>; success?: string } & Omit<React.ComponentProps<typeof Button>, "action" | "onClick">) {
  const { pending, run } = useAction();
  const [gone, setGone] = useOptimistic(false);
  return <Button {...props} data-dismissed={gone || undefined} onClick={() => !pending && run(action, { success, optimistic: () => setGone(true) })} />;
}

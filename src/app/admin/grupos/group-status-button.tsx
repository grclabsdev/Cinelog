"use client";

import { useOptimistic } from "react";
import { Button } from "@/components/ui/button";
import { setGroupStatusAction } from "@/features/admin/actions";
import { useAction } from "@/lib/use-action";

export function GroupStatusButton({ id, name, status: saved }: { id: string; name: string; status: string }) {
  const { pending, run } = useAction();
  const [status, setStatus] = useOptimistic(saved);
  if (status === "ARCHIVED") return null;
  const suspend = status === "ACTIVE";
  return (
    <Button
      size="xs"
      variant={suspend ? "destructive" : "outline"}
      aria-label={`${suspend ? "Suspender" : "Reativar"} grupo ${name}`}
      onClick={() => {
        const next = suspend ? "SUSPENDED" : "ACTIVE";
        if (!pending) run(() => setGroupStatusAction(id, next), { success: suspend ? "Grupo suspenso" : "Grupo reativado", optimistic: () => setStatus(next) });
      }}
    >
      {suspend ? "Suspender" : "Reativar"}
    </Button>
  );
}

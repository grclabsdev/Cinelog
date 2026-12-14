"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setGroupStatusAction } from "@/features/admin/actions";

export function GroupStatusButton({ id, name, status }: { id: string; name: string; status: string }) {
  const [pending, start] = useTransition();
  if (status === "ARCHIVED") return null;
  const suspend = status === "ACTIVE";
  return (
    <Button
      size="xs"
      variant={suspend ? "destructive" : "outline"}
      disabled={pending}
      aria-label={`${suspend ? "Suspender" : "Reativar"} grupo ${name}`}
      onClick={() => start(() => setGroupStatusAction(id, suspend ? "SUSPENDED" : "ACTIVE"))}
    >
      {suspend ? "Suspender" : "Reativar"}
    </Button>
  );
}

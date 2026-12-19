"use client";

import { EyeOff, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { notInterestedAction, undoNotInterestedAction } from "./actions";

export function NotInterestedButton({ kind, tmdbId, title }: { kind: "movie" | "tv"; tmdbId: number; title: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={pending}
      disabled={pending}
      aria-label={`Não tenho interesse em ${title}`}
      onClick={() =>
        start(async () => {
          const r = await notInterestedAction({ kind, tmdbId });
          if (!r.ok) return void toast.error(r.error);
          toast.success("Não vamos mais indicar este título");
          router.refresh();
        })
      }
    >
      <EyeOff aria-hidden /> Não tenho interesse
    </Button>
  );
}

export function UndoNotInterestedButton({ mediaId, title }: { mediaId: string; title: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={pending}
      disabled={pending}
      aria-label={`Voltar a indicar ${title}`}
      onClick={() =>
        start(async () => {
          const r = await undoNotInterestedAction(mediaId);
          if (!r.ok) return void toast.error(r.error);
          router.refresh();
        })
      }
    >
      <RotateCcw aria-hidden /> Voltar a indicar
    </Button>
  );
}

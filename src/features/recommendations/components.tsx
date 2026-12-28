"use client";

import { EyeOff, RotateCcw } from "lucide-react";
import { DismissButton } from "@/components/layout/dismiss-button";
import { notInterestedAction, undoNotInterestedAction } from "./actions";

export function NotInterestedButton({ kind, tmdbId, title }: { kind: "movie" | "tv"; tmdbId: number; title: string }) {
  return (
    <DismissButton
      variant="ghost"
      size="sm"
      aria-label={`Não tenho interesse em ${title}`}
      action={() => notInterestedAction({ kind, tmdbId })}
      success="Não vamos mais indicar este título"
    >
      <EyeOff aria-hidden /> Não tenho interesse
    </DismissButton>
  );
}

export function UndoNotInterestedButton({ mediaId, title }: { mediaId: string; title: string }) {
  return (
    <DismissButton variant="ghost" size="sm" aria-label={`Voltar a indicar ${title}`} action={() => undoNotInterestedAction(mediaId)} success="Título liberado para indicações">
      <RotateCcw aria-hidden /> Voltar a indicar
    </DismissButton>
  );
}

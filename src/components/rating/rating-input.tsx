"use client";

import { useId } from "react";
import { Stars } from "./stars";

/**
 * Nota 0–5 em meio ponto. Usa um <input type="range"> nativo (teclado e leitor de tela de graça)
 * com estrelas como reforço visual; "Sem nota" é explícito porque 0 ≠ sem avaliação (BR-011).
 */
export function RatingInput({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const id = useId();
  const rated = value !== null;
  const label = rated ? value.toLocaleString("pt-BR", { minimumFractionDigits: 1 }) : "Sem nota";
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Sua nota</legend>
      <div className="flex items-center gap-3">
        <Stars value={value ?? 0} className={rated ? "" : "opacity-40"} />
        <output htmlFor={id} className="min-w-16 font-mono text-sm font-semibold text-rating" aria-live="polite">
          {label}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={5}
        step={0.5}
        value={value ?? 0}
        aria-valuetext={rated ? `${label} de 5` : "Sem nota"}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent-rating)]"
      />
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input type="checkbox" checked={!rated} onChange={(e) => onChange(e.target.checked ? null : 0)} className="size-4 accent-[var(--accent-rating)]" />
        Sem nota
      </label>
    </fieldset>
  );
}

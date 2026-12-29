"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

const fmt = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1 });

/**
 * A cédula: nota 0–5 em meio ponto, marcada como no voto do público de um festival.
 * Cada casa tem duas metades tocáveis (n−0,5 à esquerda, n à direita), mais a casa 0.
 * São radios nativos: setas do teclado e leitor de tela funcionam sem código extra, e o toque
 * funciona no iOS (onde o range não pula para o ponto tocado). "Sem nota" ≠ 0 (BR-011).
 */
export function RatingInput({ value, onChange, compact = false }: { value: number | null; onChange: (v: number | null) => void; /** Casas menores, para a nota dada direto na página. */ compact?: boolean }) {
  const name = useId();
  const rated = value !== null;
  const cell = compact ? "h-9 pb-0.5" : "h-12 pb-1";

  const radio = (v: number, className: string) => (
    <label key={v} className={cn("absolute inset-y-0 cursor-pointer", className)}>
      <input
        type="radio"
        name={name}
        value={v}
        checked={value === v}
        onChange={() => onChange(v)}
        aria-label={`${fmt(v)} de 5`}
        className="peer sr-only"
      />
      {/* Anel de foco na metade focada pelo teclado. */}
      <span className="absolute inset-0.5 rounded-[3px] peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
    </label>
  );

  return (
    <fieldset className={cn("space-y-2", compact ? "max-w-72" : "max-w-sm")}>
      <legend className="sr-only">Sua nota</legend>
      <div aria-hidden className="flex items-baseline justify-between">
        <span className="t-label">Sua nota</span>
        <span className={cn("t-num leading-none font-medium", compact ? "text-xl" : "text-2xl", rated ? "text-rating" : "text-muted-foreground")}>{rated ? fmt(value) : "—"}</span>
      </div>
      <div role="radiogroup" aria-label="Nota de 0 a 5" className={cn("grid", compact ? "grid-cols-[1.75rem_repeat(5,minmax(0,1fr))] gap-1.5" : "grid-cols-[2.25rem_repeat(5,minmax(0,1fr))] gap-2")}>
        <span className={cn("relative flex items-end justify-center rounded-[4px] border t-num text-xs", cell, value === 0 ? "border-rating text-rating" : "border-subtle text-muted-foreground")}>
          0{radio(0, "inset-x-0")}
        </span>
        {[1, 2, 3, 4, 5].map((n) => {
          const fill = rated ? Math.max(0, Math.min(1, value - (n - 1))) : 0;
          return (
            <span key={n} className={cn("relative flex items-end overflow-hidden rounded-[4px] border pl-2", cell, fill > 0 ? "border-rating" : "border-subtle")}>
              <span aria-hidden className="absolute inset-y-0 left-0 bg-rating transition-[width] duration-150 ease-out" style={{ width: `${fill * 100}%` }} />
              <span aria-hidden className={cn("relative t-num text-xs", fill > 0 ? "text-background" : "text-muted-foreground")}>{n}</span>
              {radio(n - 0.5, "left-0 w-1/2")}
              {radio(n, "right-0 w-1/2")}
            </span>
          );
        })}
      </div>
      <p aria-live="polite" className="sr-only">{rated ? `Nota ${fmt(value)} de 5` : "Sem nota"}</p>
      {!compact && (
        <label className="flex min-h-12 w-fit items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={!rated} onChange={(e) => onChange(e.target.checked ? null : 0)} className="size-4 accent-[var(--accent-rating)]" />
          Sem nota
        </label>
      )}
    </fieldset>
  );
}

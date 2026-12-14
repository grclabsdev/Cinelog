import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Estrelas somente leitura; sempre acompanhadas do valor numérico (PRD §18.4). */
export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center", className)} aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative size-4">
            <Star className="absolute size-4 text-decorative" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="size-4 fill-rating text-rating" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function PersonalRating({ halfSteps, emptyLabel = "Ainda não avaliado" }: { halfSteps: number | null | undefined; emptyLabel?: string }) {
  if (halfSteps === null || halfSteps === undefined) return <span className="text-sm text-muted-foreground">{emptyLabel}</span>;
  const v = halfSteps / 2;
  const label = v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Sua nota: ${label} de 5`}>
      <Stars value={v} />
      <span className="font-mono text-sm font-semibold text-rating">{label}</span>
    </span>
  );
}

export function TmdbRating({ average, count }: { average: number | null | undefined; count: number | null | undefined }) {
  if (!count) return <span className="text-sm text-muted-foreground">Sem nota TMDB</span>;
  return (
    <span className="text-sm text-muted-foreground" aria-label={`Nota geral TMDB ${average?.toFixed(1)} de 10, ${count} votos`}>
      <span className="font-mono font-semibold text-foreground">{average?.toFixed(1)}</span>/10 TMDB · {count.toLocaleString("pt-BR")} votos
    </span>
  );
}

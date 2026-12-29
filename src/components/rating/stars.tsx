import { cn } from "@/lib/utils";

/**
 * Cédula de leitura: cinco casas, preenchidas em dourado até a nota (meia casa = meio ponto).
 * Decorativa; o valor sempre aparece em número ao lado (PRD §18.4).
 */
export function Stars({ value, className, size = "sm" }: { value: number; className?: string; size?: "sm" | "md" }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span
            key={i}
            className={cn("relative overflow-hidden rounded-[2px] border", size === "sm" ? "size-3" : "size-4", fill > 0 ? "border-rating" : "border-decorative")}
          >
            <span className="absolute inset-y-0 left-0 bg-rating" style={{ width: `${fill * 100}%` }} />
          </span>
        );
      })}
    </span>
  );
}

const fmt = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function PersonalRating({ halfSteps, emptyLabel = "Ainda não avaliado", size = "sm" }: { halfSteps: number | null | undefined; emptyLabel?: string; size?: "sm" | "md" }) {
  if (halfSteps === null || halfSteps === undefined) return <span className="text-sm text-muted-foreground">{emptyLabel}</span>;
  const v = halfSteps / 2;
  return (
    <span className="inline-flex items-center gap-2" aria-label={`Sua nota: ${fmt(v)} de 5`}>
      {size === "md" && <span className="t-stat text-rating">{fmt(v)}</span>}
      <Stars value={v} size={size} />
      {size === "sm" && <span className="t-num text-base font-semibold text-rating">{fmt(v)}</span>}
    </span>
  );
}

/** Nota geral no canto do hero: só o número; os votos ficam em Informações. */
export function HeroRating({ average, count }: { average: number | null | undefined; count: number | null | undefined }) {
  if (!count || average == null) return null;
  return (
    <p className="flex shrink-0 flex-col items-end" aria-label={`Nota geral TMDB ${fmt(average)} de 10`}>
      <span className="t-stat text-2xl">{fmt(average)}</span>
      <span className="text-xs text-muted-foreground">TMDB</span>
    </p>
  );
}

export function TmdbRating({ average, count }: { average: number | null | undefined; count: number | null | undefined }) {
  if (!count) return <span className="text-sm text-muted-foreground">Sem nota TMDB</span>;
  return (
    <span className="inline-flex items-baseline gap-2 text-sm text-muted-foreground" aria-label={`Nota geral TMDB ${average?.toFixed(1)} de 10, ${count} votos`}>
      <span className="t-stat text-foreground">{average?.toFixed(1)}</span>
      <span>
        de 10 no TMDB · <span className="t-num text-xs">{count.toLocaleString("pt-BR")}</span> votos
      </span>
    </span>
  );
}

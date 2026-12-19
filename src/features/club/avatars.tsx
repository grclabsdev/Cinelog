import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "?";

/** Rostos do grupo: iniciais sobrepostas, com "+N" quando passa do limite. */
export function Avatars({ names, max = 5, className }: { names: string[]; max?: number; className?: string }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <span className={cn("flex items-center", className)} aria-label={names.join(", ")} role="img">
      {shown.map((n, i) => (
        <span
          key={i}
          aria-hidden
          className="-ml-2 flex size-8 items-center justify-center rounded-full border-2 border-background bg-elevated text-[11px] font-semibold first:ml-0"
        >
          {initials(n)}
        </span>
      ))}
      {rest > 0 && (
        <span aria-hidden className="-ml-2 flex size-8 items-center justify-center rounded-full border-2 border-background bg-surface text-[11px] text-muted-foreground tabular-nums">
          +{rest}
        </span>
      )}
    </span>
  );
}

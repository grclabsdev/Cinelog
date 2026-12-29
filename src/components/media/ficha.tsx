import { ExpandLink, ExpandTarget } from "./expand";
import { Poster, type PosterStamp } from "./poster";
import { cn } from "@/lib/utils";

/** Lista de fichas: fios de 1px entre os registros, sem caixas. */
export function FichaList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={cn("border-t border-subtle", className)} {...props} />;
}

/**
 * Uma ficha do catálogo: número opcional (já formatado pelo chamador), pôster, título condensado, metadados em linha e ações.
 * O título é o link; as ações ficam fora dele para não aninhar controles.
 */
export function Ficha({
  href,
  title,
  posterPath,
  index,
  stamp,
  meta,
  children,
  aside,
}: {
  href: string;
  title: string;
  posterPath: string | null;
  index?: React.ReactNode;
  stamp?: PosterStamp | null;
  meta?: React.ReactNode;
  children?: React.ReactNode;
  /** Coluna à direita (nota, posição). */
  aside?: React.ReactNode;
}) {
  return (
    <li className="flex gap-4 border-b border-subtle py-4 has-data-dismissed:hidden">
      {index !== undefined && <span className="t-num w-8 shrink-0 pt-0.5 text-xs text-muted-foreground">{index}</span>}
      <ExpandTarget id={href}>
        <ExpandLink id={href} href={href} title={title} posterPath={posterPath} tabIndex={-1} aria-hidden className="w-14 shrink-0 self-start sm:w-16">
          <Poster path={posterPath} title={title} sizes="64px" stamp={stamp} />
        </ExpandLink>
      </ExpandTarget>
      <div className="min-w-0 flex-1 space-y-2">
        <ExpandLink id={href} href={href} title={title} posterPath={posterPath} className="t-title block text-lg hover:text-rating focus-visible:underline focus-visible:outline-none">
          {title}
        </ExpandLink>
        {meta && <div className="text-xs text-muted-foreground tabular-nums">{meta}</div>}
        {children}
      </div>
      {aside && <div className="shrink-0 pt-0.5">{aside}</div>}
    </li>
  );
}

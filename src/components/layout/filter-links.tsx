import Link from "next/link";
import { cn } from "@/lib/utils";

/** Filtros como links (funcionam sem JS e ficam no histórico). Abas de índice: sublinhado no ativo. */
export function FilterLinks({
  label,
  options,
  current,
  prefetch = true,
}: {
  label: string;
  options: { href: string; label: string; value: string }[];
  current: string;
  /** Cada opção à vista é carregada antes do toque; use "auto" quando a consulta for cara. */
  prefetch?: true | "auto";
}) {
  return (
    <nav aria-label={label} className="-mx-4 flex snap-x scroll-px-4 gap-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      {options.map((o) => (
        <Link
          key={o.value}
          href={o.href}
          prefetch={prefetch}
          aria-current={o.value === current ? "page" : undefined}
          className={cn(
            "flex min-h-10 shrink-0 snap-start items-center border-b-2 border-transparent text-sm whitespace-nowrap text-muted-foreground hover:text-foreground",
            "aria-[current=page]:border-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground",
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

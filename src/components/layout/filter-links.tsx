import Link from "next/link";
import { cn } from "@/lib/utils";

/** Filtros como links (funcionam sem JS e ficam no histórico). */
export function FilterLinks({ label, options, current }: { label: string; options: { href: string; label: string; value: string }[]; current: string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Link
          key={o.value}
          href={o.href}
          aria-current={o.value === current ? "page" : undefined}
          className={cn(
            "rounded-full border border-subtle px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground",
            "aria-[current=page]:border-foreground aria-[current=page]:text-foreground",
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

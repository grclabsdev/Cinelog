import Link from "next/link";
import { Poster } from "./poster";

export function MediaCard({
  href,
  title,
  posterPath,
  meta,
  children,
}: {
  href: string;
  title: string;
  posterPath: string | null;
  meta?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <li className="group flex flex-col gap-2">
      <Link href={href} className="rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
        <Poster path={posterPath} title={title} className="transition-transform group-hover:-translate-y-0.5" />
        <span className="mt-2 line-clamp-2 block text-sm font-medium">{title}</span>
      </Link>
      {meta && <div className="text-xs text-muted-foreground">{meta}</div>}
      {children}
    </li>
  );
}

export const POSTER_GRID = "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6";

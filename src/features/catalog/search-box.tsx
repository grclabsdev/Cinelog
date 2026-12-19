"use client";

import { Loader2, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Poster, stampFor } from "@/components/media/poster";
import { Input } from "@/components/ui/input";
import { searchAction } from "@/features/library/actions";
import type { SearchHit } from "@/features/library/actions";

const MIN_CHARS = 2;

/** Busca no TMDB via Server Action, com debounce e mínimo de caracteres (PRD §7.3). */
export function SearchBox({ autoFocus = false }: { autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
    const [results, setResults] = useState<SearchHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_CHARS) return;
    const t = setTimeout(() => {
      start(async () => {
        const res = await searchAction({ query: q }).catch(() => ({ ok: false as const, error: "Sem conexão com o servidor. Tente de novo." }));
        if (res.ok) {
          setResults(res.items);
          setError(null);
        } else setError(res.error);
      });
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  // Resultados só valem enquanto a busca tem o mínimo de caracteres.
  const items = query.trim().length >= MIN_CHARS ? results : null;

  return (
    <section aria-label="Buscar filmes e séries" className="space-y-3">
      <div className="relative">
          <Search aria-hidden className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoFocus={autoFocus}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar filme ou série…"
            aria-label="Buscar filme ou série pelo nome"
            className="h-12 pr-10 pl-10 text-base"
          />
          {pending && <Loader2 aria-hidden className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      <div aria-live="polite" className="sr-only">
        {pending ? "Buscando" : items ? `${items.length} resultados` : ""}
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {items && items.length === 0 && !pending && <p className="text-sm text-muted-foreground">Nada encontrado para “{query}”.</p>}
      {items && items.length > 0 && (
        <ul className={`border-t border-subtle transition-opacity ${pending ? "opacity-60" : ""}`}>
          {items.map((it) => (
            <li key={`${it.mediaType}-${it.id}`}>
              <Link
                href={`/app/titulo/${it.mediaType}/${it.id}`}
                className="flex gap-3 border-b border-subtle py-3 hover:bg-surface focus-visible:bg-surface focus-visible:outline-none"
              >
                <Poster path={it.posterPath} title={it.title} sizes="48px" className="w-12 shrink-0" stamp={stampFor(it.status)} />
                <div className="min-w-0 space-y-1">
                  <span className="t-title block text-base">{it.title}</span>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {[it.mediaType === "movie" ? "Filme" : "Série", it.year, it.originalTitle !== it.title ? it.originalTitle : null, it.voteCount ? `TMDB ${it.voteAverage.toFixed(1)}` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {it.overview && <p className="line-clamp-2 text-sm text-muted-foreground">{it.overview}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

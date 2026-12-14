"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Poster } from "@/components/media/poster";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { searchAction } from "@/features/library/actions";
import type { SearchItem } from "@/server/integrations/tmdb";

const MIN_CHARS = 2;

/** Busca no TMDB via Server Action, com debounce e mínimo de caracteres (PRD §7.3). */
export function SearchBox() {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [results, setResults] = useState<SearchItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_CHARS) return;
    const y = /^\d{4}$/.test(year) ? Number(year) : undefined;
    const t = setTimeout(() => {
      start(async () => {
        const res = await searchAction({ query: q, year: y });
        if (res.ok) {
          setResults(res.items);
          setError(null);
        } else setError(res.error);
      });
    }, 350);
    return () => clearTimeout(t);
  }, [query, year]);

  // Resultados só valem enquanto a busca tem o mínimo de caracteres.
  const items = query.trim().length >= MIN_CHARS ? results : null;

  return (
    <section aria-label="Buscar filmes e séries" className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar filme ou série…"
            aria-label="Buscar filme ou série pelo nome"
            className="h-11 pl-9"
          />
        </div>
        <Input
          value={year}
          onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          placeholder="Ano"
          aria-label="Filtrar por ano (opcional)"
          className="h-11 w-20"
        />
      </div>
      <div aria-live="polite" className="sr-only">
        {pending ? "Buscando" : items ? `${items.length} resultados` : ""}
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {items && items.length === 0 && !pending && <p className="text-sm text-muted-foreground">Nada encontrado para “{query}”.</p>}
      {items && items.length > 0 && (
        <ul className={`space-y-2 transition-opacity ${pending ? "opacity-60" : ""}`}>
          {items.map((it) => (
            <li key={`${it.mediaType}-${it.id}`}>
              <Link
                href={`/app/titulo/${it.mediaType}/${it.id}`}
                className="flex gap-3 rounded-xl p-2 hover:bg-elevated focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Poster path={it.posterPath} title={it.title} sizes="56px" className="w-14 shrink-0" />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{it.title}</span>
                    <Badge variant="outline">{it.mediaType === "movie" ? "Filme" : "Série"}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {[it.year, it.originalTitle !== it.title ? it.originalTitle : null, it.voteCount ? `${it.voteAverage.toFixed(1)}/10 TMDB` : null]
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

"use client";

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useOptimistic, useState } from "react";
import { ExpandLink, ExpandTarget } from "@/components/media/expand";
import { Poster } from "@/components/media/poster";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";
import { saveLifetimeAction } from "./actions";

type Item = { id: string; tmdbId: number; mediaType: "MOVIE" | "TV"; title: string; posterPath: string | null };

/** Top 10 da vida: ordem manual, só títulos assistidos (PRD §13.1). Cada mudança salva a lista inteira. */
export function LifetimeEditor({ initial, candidates }: { initial: Item[]; candidates: Item[] }) {
  const [items, setItems] = useOptimistic(initial);
  const [pick, setPick] = useState("");
  const { run } = useAction();

  // Cada toque muda a lista na hora; os envios seguem em fila, sempre com a lista inteira.
  const save = (next: Item[]) => run(() => saveLifetimeAction(next.map((i) => i.id)), { optimistic: () => setItems(next) });
  const move = (i: number, d: -1 | 1) => {
    const n = [...items];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    save(n);
  };
  const available = candidates.filter((c) => !items.some((i) => i.id === c.id));

  return (
    <div className="space-y-4">
      {items.length === 0 && <p className="text-sm text-muted-foreground">Sua lista está vazia. Escolha até 10 títulos que você já assistiu.</p>}
      <ol className="space-y-2">
        {items.map((m, i) => (
          <li key={m.id} className="flex items-center gap-4 border-b border-subtle py-2">
            <span className="t-num w-7 text-base font-semibold text-rating">{String(i + 1).padStart(2, "0")}</span>
            <ExpandTarget id={`vida:${m.id}`}>
              <Poster path={m.posterPath} title={m.title} sizes="64px" className="w-12 shrink-0" />
            </ExpandTarget>
            <ExpandLink id={`vida:${m.id}`} title={m.title} posterPath={m.posterPath} href={`/app/titulo/${m.mediaType === "MOVIE" ? "movie" : "tv"}/${m.tmdbId}`} className="min-w-0 flex-1 truncate font-medium hover:underline">
              {m.title}
            </ExpandLink>
            <div className="flex shrink-0">
              <Button size="icon" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Subir ${m.title}`}>
                <ArrowUp aria-hidden />
              </Button>
              <Button size="icon" variant="ghost" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={`Descer ${m.title}`}>
                <ArrowDown aria-hidden />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => save(items.filter((x) => x.id !== m.id))} aria-label={`Tirar ${m.title} do Top 10`}>
                <X aria-hidden />
              </Button>
            </div>
          </li>
        ))}
      </ol>
      {items.length < 10 &&
        (available.length === 0 ? (
          <p className="text-sm text-muted-foreground">Registre filmes ou episódios como assistidos para poder adicioná-los aqui.</p>
        ) : (
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const c = available.find((x) => x.id === pick);
              if (c) save([...items, c]);
              setPick("");
            }}
          >
            <label htmlFor="add-top" className="sr-only">Título para adicionar</label>
            <select id="add-top" value={pick} onChange={(e) => setPick(e.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-input/30 px-2 text-sm">
              <option value="">Escolha um título assistido…</option>
              {available.map((c) => (
                <option key={c.id} value={c.id}>{c.title} ({c.mediaType === "MOVIE" ? "filme" : "série"})</option>
              ))}
            </select>
            <Button type="submit" disabled={!pick}>
              <Plus aria-hidden /> Adicionar
            </Button>
          </form>
        ))}
    </div>
  );
}

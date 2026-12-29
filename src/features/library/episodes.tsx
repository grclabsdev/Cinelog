"use client";

import { Check, ChevronDown, Pencil } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState } from "react";
import { toast } from "sonner";
import { TmdbImage } from "@/components/media/tmdb-image";
import { RatingInput } from "@/components/rating/rating-input";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import * as actions from "./actions";
import { RecordDialog, type SavedRecord, toSaved, useRecordDialog } from "./components";

type EpisodeRef = { tvId: number; season: number; episode: number };
const SEEN: SavedRecord = { watchedAt: null, ratingHalfSteps: null, review: null };

/** Visto e não visto num toque. Sem travar durante o envio: toques seguidos vão em fila e vale o último. */
function useEpisode(ref: EpisodeRef, watch: SavedRecord | null) {
  const { run } = useAction();
  const [shown, setShown] = useOptimistic(watch);
  const save = (record: SavedRecord, options: Parameters<typeof run>[1] = {}) =>
    run(
      () =>
        actions.saveEpisodeAction({
          ...ref,
          ...(record.watchedAt ? { watchedAt: record.watchedAt } : {}),
          rating: record.ratingHalfSteps === null ? null : record.ratingHalfSteps / 2,
          review: record.review,
        }),
      { ...options, optimistic: () => setShown(record) },
    );
  const toggle = () => {
    if (!shown) return save(SEEN);
    run(() => actions.removeEpisodeAction(ref), { optimistic: () => setShown(null) });
    // O check é fácil de tocar sem querer: nota e comentário não somem sem volta.
    if (shown.ratingHalfSteps !== null || shown.review)
      toast("Episódio desmarcado. A nota e o comentário saíram junto.", { action: { label: "Desfazer", onClick: () => save(shown) } });
  };
  return { shown, save, toggle, run, setShown };
}

function CheckButton({ on, label, onClick, className }: { on: boolean; label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `${label}: visto. Desmarcar` : `Marcar ${label} como visto`}
      onClick={onClick}
      className={cn("group/check flex size-12 shrink-0 items-center justify-center rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none", className)}
    >
      <span className={cn("flex size-7 items-center justify-center rounded-full border-2 transition-[background-color,border-color,scale] duration-200 group-active/check:scale-90", on ? "border-watched bg-watched text-background" : "border-foreground/40 text-transparent")}>
        <Check aria-hidden strokeWidth={3} className="size-4" />
      </span>
    </button>
  );
}

export type EpisodeItem = {
  number: number;
  name: string;
  stillPath: string | null;
  released: boolean;
  watch: SavedRecord | null;
  /** Lançados antes deste e ainda sem registro. */
  earlierUnwatched: number;
};
export type SeasonItem = { number: number; name: string; episodes: EpisodeItem[] };

/** Barra da série: a temporada num select, e ao lado o que a página quiser oferecer. Embaixo, os episódios dela. */
export function SeasonEpisodes({ tvId, seasons, initial, children }: { tvId: number; seasons: SeasonItem[]; initial: number; children?: React.ReactNode }) {
  // Só a pessoa troca de temporada: marcar o último episódio não muda a lista nem a rolagem.
  const [number, setNumber] = useState(initial);
  const season = seasons.find((s) => s.number === number) ?? seasons[0];
  return (
    <section aria-label="Episódios" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {season && (
          <span className="relative">
          <select
            aria-label="Temporada"
            value={season.number}
            onChange={(e) => setNumber(Number(e.target.value))}
            className="h-10 max-w-48 min-w-0 cursor-pointer appearance-none truncate rounded-md bg-foreground pr-9 pl-4 text-sm font-semibold text-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none pointer-coarse:h-12"
          >
            {seasons.map((s) => <option key={s.number} value={s.number}>{s.name}</option>)}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-background" />
          </span>
        )}
        {children}
      </div>
      {season && (
        <ol className="space-y-2">
          {season.episodes.map((e) => <EpisodeRow key={`${season.number}x${e.number}`} tvId={tvId} season={season.number} episode={e} />)}
        </ol>
      )}
    </section>
  );
}

function EpisodeRow({ tvId, season, episode: e }: { tvId: number; season: number; episode: EpisodeItem }) {
  const ref = { tvId, season, episode: e.number };
  const { shown, toggle, run, setShown } = useEpisode(ref, e.watch);
  const markEarlier = () =>
    run(async () => {
      const r = await actions.markUpToAction(ref);
      if (r.ok) toast.success(r.count === 1 ? "1 episódio marcado" : `${r.count} episódios marcados`);
      return r;
    }, { optimistic: () => setShown(shown ?? SEEN) });
  const onCheck = () => {
    toggle();
    if (!shown && e.earlierUnwatched > 0)
      toast(e.earlierUnwatched === 1 ? "Há 1 episódio anterior sem marcar." : `Há ${e.earlierUnwatched} episódios anteriores sem marcar.`, { id: "anteriores", action: { label: "Marcar também", onClick: markEarlier } });
  };
  return (
    <li className="relative flex items-center gap-4 overflow-hidden rounded-xl glass-tile pr-2">
      <div className="relative aspect-video w-32 shrink-0 self-stretch bg-elevated sm:w-40">
        {e.stillPath && <TmdbImage kind="still" src={e.stillPath} alt="" fill sizes="160px" className={cn("object-cover transition-opacity", !e.released && "opacity-40")} />}
      </div>
      <div className="min-w-0 flex-1 py-2">
        <p className="text-xs text-muted-foreground">Episódio {e.number}</p>
        <h3 className="line-clamp-2 font-sans text-base leading-snug font-medium tracking-normal normal-case">
          {/* O link cobre o cartão inteiro; o check fica por cima. */}
          <Link prefetch href={`/app/titulo/tv/${tvId}/${season}/${e.number}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
            {e.name}
          </Link>
        </h3>
      </div>
      {e.released ? (
        <CheckButton on={!!shown} label={`episódio ${e.number}, ${e.name}`} onClick={onCheck} className="relative z-10" />
      ) : (
        <span className="pr-2 text-xs text-muted-foreground">Em breve</span>
      )}
    </li>
  );
}

/** Topo da página do episódio: visto e nota na hora do toque; data e comentário num diálogo. */
export function EpisodePanel({ label, watch, ...ref }: EpisodeRef & { label: string; watch: SavedRecord | null }) {
  const { shown, save, toggle } = useEpisode(ref, watch);
  const dialog = useRecordDialog(shown);
  return (
    <div className="space-y-4">
      <section aria-label="Seu registro" className="flex items-end justify-between gap-4 rounded-xl glass-tile p-4">
        <div className="min-w-0 flex-1">
          {/* Dar nota já marca como visto. */}
          <RatingInput compact value={shown?.ratingHalfSteps != null ? shown.ratingHalfSteps / 2 : null} onChange={(v) => save({ ...(shown ?? SEEN), ratingHalfSteps: v === null ? null : v * 2 })} />
        </div>
        <div className="-m-1 flex flex-col items-center">
          <span aria-hidden className="text-xs text-muted-foreground">Visto</span>
          <CheckButton on={!!shown} label={label} onClick={toggle} />
        </div>
      </section>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={dialog.show}>
          <Pencil aria-hidden /> {shown?.review ? "Editar comentário e data" : "Comentário e data"}
        </Button>
        {shown?.ratingHalfSteps != null && (
          <Button variant="ghost" size="sm" onClick={() => save({ ...shown, ratingHalfSteps: null })}>Tirar nota</Button>
        )}
      </div>
      {shown?.review && (
        <figure className="rounded-xl glass-tile p-4">
          <figcaption className="t-label mb-2">Seu comentário</figcaption>
          <blockquote className="text-sm leading-relaxed whitespace-pre-line">{shown.review}</blockquote>
        </figure>
      )}
      {dialog.mounted && (
        <RecordDialog
          {...dialog.props}
          title={label}
          onSave={(v) => {
            dialog.submit(v);
            save(toSaved(v), { success: "Episódio salvo", after: dialog.saved, onError: dialog.failed });
          }}
        />
      )}
    </div>
  );
}

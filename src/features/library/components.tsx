"use client";

import { Bookmark, BookmarkCheck, Check, Circle, CircleCheck, ListChecks, Pencil, Trash2 } from "lucide-react";
import { useOptimistic, useState } from "react";
import { toast } from "sonner";
import { PersonalRating } from "@/components/rating/stars";
import { RatingInput } from "@/components/rating/rating-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import * as actions from "./actions";

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD no fuso local
const toDateInput = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-CA") : today());
// Meio-dia local: a data escolhida não "vira" o dia ao converter para UTC.
const fromDateInput = (d: string) => new Date(`${d}T12:00:00`).toISOString();

type SavedRecord = { watchedAt: string | null; ratingHalfSteps: number | null; review: string | null };
type RecordInput = { watchedAt: string; rating: number | null; review: string | null };

const toInput = (r: SavedRecord | null) => ({ watchedAt: r?.watchedAt, rating: r?.ratingHalfSteps != null ? r.ratingHalfSteps / 2 : null, review: r?.review ?? null });
const toSaved = (v: RecordInput): SavedRecord => ({ watchedAt: v.watchedAt, ratingHalfSteps: v.rating === null ? null : v.rating * 2, review: v.review });

/** Abre e fecha o registro. O diálogo fecha ao salvar, sem esperar o servidor; se falhar, reabre com o que a pessoa escreveu. */
function useRecordDialog(record: SavedRecord | null) {
  const [state, setState] = useState<"closed" | "open" | "closing">("closed");
  const [draft, setDraft] = useState<RecordInput | null>(null);
  return {
    mounted: state !== "closed",
    show: () => setState("open"),
    submit: (v: RecordInput) => {
      setDraft(v);
      setState("closing");
    },
    saved: () => setDraft(null),
    failed: () => setState("open"),
    props: {
      open: state === "open",
      initial: draft ?? toInput(record),
      onOpenChange: (o: boolean) => {
        setState(o ? "open" : "closing");
        if (!o) setDraft(null);
      },
      // Só desmonta depois da animação de saída.
      onClosed: () => setState((s) => (s === "closing" ? "closed" : s)),
    },
  };
}

/** Formulário de registro (filme ou episódio): data, nota e comentário privado. */
function RecordDialog({
  open,
  onOpenChange,
  onClosed,
  title,
  initial,
  onSave,
  pending,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onClosed: () => void;
  title: string;
  initial: { watchedAt?: string | null; rating: number | null; review: string | null };
  onSave: (v: RecordInput) => void;
  pending: boolean;
}) {
  const [date, setDate] = useState(toDateInput(initial.watchedAt));
  const [rating, setRating] = useState<number | null>(initial.rating);
  const [review, setReview] = useState(initial.review ?? "");
  return (
    <Dialog open={open} onOpenChange={onOpenChange} onOpenChangeComplete={(o) => !o && onClosed()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Nota e comentário são privados. Só aparecem se você compartilhar.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            onSave({ watchedAt: fromDateInput(date), rating, review: review.trim() || null });
          }}
        >
          {/* A cédula vem primeiro: votar é o gesto principal do registro. */}
          <RatingInput value={rating} onChange={setRating} />
          <div className="space-y-2">
            <Label htmlFor="watched-at">Quando você assistiu</Label>
            <Input id="watched-at" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} className="t-num" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="review">Comentário (opcional)</Label>
            <Textarea id="review" maxLength={5000} rows={4} value={review} onChange={(e) => setReview(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="submit" size="lg" disabled={pending} className="w-full bg-watched text-background hover:bg-watched/85 sm:w-auto">
              <Check aria-hidden /> Salvar registro
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ConfirmRemove({ label, onConfirm, pending }: { label: string; onConfirm: () => void; pending: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden /> Remover registro
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover registro?</DialogTitle>
            <DialogDescription>{label} Isso não pode ser desfeito.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button className="bg-danger text-background hover:bg-danger/85" disabled={pending} onClick={() => { onConfirm(); setOpen(false); }}>
              Remover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function WatchlistButton({ kind, tmdbId, active }: { kind: "movie" | "tv"; tmdbId: number; active: boolean }) {
  const { pending, run } = useAction();
  const [on, setOn] = useOptimistic(active);
  return (
    <Button
      variant="outline"
      aria-pressed={on}
      aria-busy={pending}
      // Sem `disabled`: o botão já mostra o novo estado; cliques durante o envio são só ignorados.
      onClick={() => !pending && run(() => actions.watchlistAction({ kind, tmdbId, on: !on }), { optimistic: () => setOn(!on) })}
      className={cn(on && "border-watchlist bg-watchlist/10 text-watchlist hover:bg-watchlist/20")}
    >
      {on ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />}
      {on ? "Na lista de desejos" : "Quero assistir"}
    </Button>
  );
}

export function MovieActions({
  tmdbId,
  title,
  record,
  inWatchlist,
}: {
  tmdbId: number;
  title: string;
  record: SavedRecord | null;
  inWatchlist: boolean;
}) {
  const { pending, run } = useAction();
  const [shown, setShown] = useOptimistic(record);
  const dialog = useRecordDialog(shown);
  const watched = !!shown;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button
          aria-pressed={watched}
          aria-busy={pending}
          onClick={() => !pending && dialog.show()}
          variant="outline"
          aria-label={watched ? "Assistido. Editar registro" : undefined}
          // Preenchido em verde só depois de visto: antes é um convite, não um estado.
          className={cn(watched && "border-watched bg-watched text-background hover:bg-watched/85 hover:text-background")}
        >
          {watched ? <CircleCheck aria-hidden /> : <Circle aria-hidden />}
          {watched ? "Assistido · editar" : "Marcar como assistido"}
        </Button>
        {!watched && <WatchlistButton kind="movie" tmdbId={tmdbId} active={inWatchlist} />}
        {watched && (
          <ConfirmRemove
            label={`O registro, a nota e o comentário de “${title}” serão apagados.`}
            pending={pending}
            onConfirm={() => run(() => actions.removeRecordAction({ kind: "movie", tmdbId }), { success: "Registro removido", optimistic: () => setShown(null) })}
          />
        )}
        {dialog.mounted && (
          <RecordDialog
            {...dialog.props}
            title={title}
            pending={pending}
            onSave={(v) => {
              dialog.submit(v);
              run(() => actions.saveMovieAction({ tmdbId, ...v }), { success: "Registro salvo", optimistic: () => setShown(toSaved(v)), after: dialog.saved, onError: dialog.failed });
            }}
          />
        )}
      </div>
      {/* Nota e comentário moram aqui, e não na página, para mudarem no mesmo instante do salvar. */}
      <section aria-labelledby="sua-nota" className="rounded-xl glass-tile p-4">
        <h2 id="sua-nota" className="t-label mb-2">Sua nota</h2>
        <PersonalRating halfSteps={shown?.ratingHalfSteps} size="md" />
      </section>
      {shown?.review && (
        <figure className="border-t border-subtle pt-4">
          <figcaption className="t-label mb-2">Seu comentário</figcaption>
          <blockquote className="text-sm leading-relaxed whitespace-pre-line">{shown.review}</blockquote>
        </figure>
      )}
    </div>
  );
}

// Assistindo e Concluída são deduzidas dos episódios; só as escolhas que os episódios não revelam ficam à mão.
const SERIES_STATUS = [
  { value: "PAUSED", label: "Pausada" },
  { value: "DROPPED", label: "Parei de assistir" },
] as const;

type EpisodeRef = { season: number; episode: number };

export function SeriesActions({
  tmdbId,
  title,
  status: saved,
  lastReleased,
}: {
  tmdbId: number;
  title: string;
  status: string | null;
  /** Último episódio lançado ainda não visto em sequência; ausente quando tudo o que saiu já foi visto. */
  lastReleased: EpisodeRef | null;
}) {
  const { pending, run } = useAction();
  const [status, setStatus] = useOptimistic(saved);
  const [hasMore, setHasMore] = useOptimistic(!!lastReleased);
  const [confirmAll, setConfirmAll] = useState(false);
  const [last, setLast] = useState<string | null>(null); // só o botão tocado mostra o spinner
  const tracking = status !== null && status !== "WANT_TO_WATCH";
  const markAll = () => {
    setConfirmAll(false);
    if (!lastReleased) return;
    setLast("all");
    run(async () => {
      const r = await actions.markUpToAction({ tvId: tmdbId, ...lastReleased });
      if (r.ok) toast.success(r.count === 1 ? "1 episódio marcado" : `${r.count} episódios marcados`);
      return r;
    }, {
      optimistic: () => {
        setHasMore(false);
        setStatus("WATCHING");
      },
    });
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {hasMore && (
          <Button variant="outline" aria-busy={pending && last === "all"} onClick={() => !pending && setConfirmAll(true)}>
            <ListChecks aria-hidden /> Já vi a série toda
          </Button>
        )}
        {!tracking && <WatchlistButton kind="tv" tmdbId={tmdbId} active={status === "WANT_TO_WATCH"} />}
      </div>
      {tracking && (
        <div role="group" aria-label="Status da série" className="flex flex-wrap items-center gap-2">
          {SERIES_STATUS.map((s) => {
            const on = status === s.value;
            return (
              <Button
                key={s.value}
                variant="ghost"
                size="sm"
                aria-pressed={on}
                aria-busy={pending && last === s.value}
                // Tocar de novo desfaz: a série volta a "Assistindo".
                onClick={() => !pending && (setLast(s.value), run(() => actions.seriesStatusAction({ tmdbId, status: on ? "WATCHING" : s.value }), { optimistic: () => setStatus(on ? "WATCHING" : s.value) }))}
                className={cn(on && "bg-elevated text-foreground")}
              >
                {on && <Check aria-hidden />} {s.label}
              </Button>
            );
          })}
          <ConfirmRemove
            label={`A série “${title}” e todos os episódios registrados (com notas e comentários) serão removidos da sua biblioteca.`}
            pending={pending}
            onConfirm={() => run(() => actions.removeRecordAction({ kind: "tv", tmdbId }), { success: "Série removida", optimistic: () => setStatus(null) })}
          />
        </div>
      )}
      <Dialog open={confirmAll} onOpenChange={setConfirmAll}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Marcar a série toda?</DialogTitle>
            <DialogDescription>Todos os episódios já lançados de “{title}” entram como vistos hoje. Notas e datas que você já registrou continuam como estão.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAll(false)}>Cancelar</Button>
            <Button className="bg-watched text-background hover:bg-watched/85" onClick={markAll}>Marcar todos</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function EpisodeControls({
  tvId,
  season,
  episode,
  label,
  released,
  watch,
  earlierUnwatched = 0,
}: {
  tvId: number;
  season: number;
  episode: number;
  label: string;
  released: boolean;
  watch: SavedRecord | null;
  /** Episódios lançados antes deste e ainda sem registro: ao marcar, pergunta se eles também foram vistos. */
  earlierUnwatched?: number;
}) {
  const [ask, setAsk] = useState(false);
  const { pending, run } = useAction();
  const [shown, setShown] = useOptimistic(watch);
  const dialog = useRecordDialog(shown);
  const watched = !!shown;
  const markShown = () => setShown(shown ?? { watchedAt: null, ratingHalfSteps: null, review: null });
  const ref = { tvId, season, episode };
  if (!released) return <span className="text-xs text-muted-foreground">Ainda não lançado</span>;
  const markOne = () => run(() => actions.saveEpisodeAction(ref), { optimistic: markShown });
  const markUpTo = () =>
    run(async () => {
      const r = await actions.markUpToAction(ref);
      if (r.ok) toast.success(r.count === 1 ? "1 episódio marcado" : `${r.count} episódios marcados`);
      return r;
    }, { optimistic: markShown });
  const toggle = () => {
    if (pending) return;
    if (watched) return run(() => actions.removeEpisodeAction(ref), { optimistic: () => setShown(null) });
    if (earlierUnwatched > 0) return setAsk(true);
    markOne();
  };
  return (
    <div className="space-y-2">
      {shown?.ratingHalfSteps != null && <PersonalRating halfSteps={shown.ratingHalfSteps} />}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          aria-pressed={watched}
          aria-busy={pending}
          aria-label={watched ? `${label}: visto. Desmarcar` : `Marcar ${label} como visto`}
          onClick={toggle}
          className={cn(watched && "border-watched bg-watched text-background hover:bg-watched/85 hover:text-background")}
        >
          {watched ? <CircleCheck aria-hidden /> : <Circle aria-hidden />} {watched ? "Visto" : "Marcar visto"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => !pending && dialog.show()} aria-label={`Avaliar ou comentar ${label}`}>
          <Pencil aria-hidden /> {shown?.ratingHalfSteps != null ? "Editar nota" : "Avaliar"}
        </Button>
        <Dialog open={ask} onOpenChange={setAsk}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Você viu os anteriores?</DialogTitle>
              <DialogDescription>
                {earlierUnwatched === 1 ? "Há 1 episódio" : `Há ${earlierUnwatched} episódios`} antes de {label} sem registro. Quer marcar {earlierUnwatched === 1 ? "ele" : "eles"} também?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setAsk(false); markOne(); }}>Só este</Button>
              <Button className="bg-watched text-background hover:bg-watched/85" onClick={() => { setAsk(false); markUpTo(); }}>
                Sim, marcar {earlierUnwatched + 1}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {dialog.mounted && (
          <RecordDialog
            {...dialog.props}
            title={label}
            pending={pending}
            onSave={(v) => {
              dialog.submit(v);
              run(() => actions.saveEpisodeAction({ ...ref, ...v }), { success: "Episódio salvo", optimistic: () => setShown(toSaved(v)), after: dialog.saved, onError: dialog.failed });
            }}
          />
        )}
      </div>
    </div>
  );
}

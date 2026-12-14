"use client";

import { Bookmark, BookmarkCheck, Check, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { RatingInput } from "@/components/rating/rating-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import * as actions from "./actions";

type Result = { ok: true } | { ok: false; error: string };

function useAction() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<Result>, success?: string, after?: () => void) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) return void toast.error(res.error);
      if (success) toast.success(success);
      after?.();
      router.refresh();
    });
  return { pending, run };
}

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD no fuso local
const toDateInput = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-CA") : today());
// Meio-dia local: a data escolhida não "vira" o dia ao converter para UTC.
const fromDateInput = (d: string) => new Date(`${d}T12:00:00`).toISOString();

/** Formulário de registro (filme ou episódio): data, nota e comentário privado. */
function RecordDialog({
  open,
  onOpenChange,
  title,
  initial,
  onSave,
  pending,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  initial: { watchedAt?: string | null; rating: number | null; review: string | null };
  onSave: (v: { watchedAt: string; rating: number | null; review: string | null }) => void;
  pending: boolean;
}) {
  const [date, setDate] = useState(toDateInput(initial.watchedAt));
  const [rating, setRating] = useState<number | null>(initial.rating);
  const [review, setReview] = useState(initial.review ?? "");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Nota e comentário são privados. Só aparecem se você compartilhar.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            onSave({ watchedAt: fromDateInput(date), rating, review: review.trim() || null });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="watched-at">Quando você assistiu</Label>
            <Input id="watched-at" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <RatingInput value={rating} onChange={setRating} />
          <div className="space-y-2">
            <Label htmlFor="review">Comentário (opcional)</Label>
            <Textarea id="review" maxLength={5000} rows={4} value={review} onChange={(e) => setReview(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending} className="bg-watched text-black hover:bg-watched/85">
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
            <Button className="bg-danger text-white hover:bg-danger/85" disabled={pending} onClick={() => { onConfirm(); setOpen(false); }}>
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
  return (
    <Button
      variant="outline"
      aria-pressed={active}
      disabled={pending}
      onClick={() => run(() => actions.watchlistAction({ kind, tmdbId, on: !active }), active ? "Removido da lista de desejos" : "Adicionado à lista de desejos")}
      className={cn(active && "border-watchlist bg-watchlist/15 text-watchlist hover:bg-watchlist/25")}
    >
      {active ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />}
      {active ? "Na lista de desejos" : "Quero assistir"}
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
  record: { watchedAt: string | null; ratingHalfSteps: number | null; review: string | null } | null;
  inWatchlist: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();
  const watched = !!record;
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        aria-pressed={watched}
        onClick={() => setOpen(true)}
        variant="outline"
        className={cn(watched && "border-watched bg-watched/15 text-watched hover:bg-watched/25")}
      >
        {watched ? <Pencil aria-hidden /> : <Check aria-hidden />}
        {watched ? "Assistido · editar registro" : "Marcar como assistido"}
      </Button>
      {!watched && <WatchlistButton kind="movie" tmdbId={tmdbId} active={inWatchlist} />}
      {watched && (
        <ConfirmRemove
          label={`O registro, a nota e o comentário de “${title}” serão apagados.`}
          pending={pending}
          onConfirm={() => run(() => actions.removeRecordAction({ kind: "movie", tmdbId }), "Registro removido")}
        />
      )}
      {open && (
        <RecordDialog
          open={open}
          onOpenChange={setOpen}
          title={title}
          pending={pending}
          initial={{ watchedAt: record?.watchedAt, rating: record?.ratingHalfSteps != null ? record.ratingHalfSteps / 2 : null, review: record?.review ?? null }}
          onSave={(v) => run(() => actions.saveMovieAction({ tmdbId, ...v }), "Registro salvo", () => setOpen(false))}
        />
      )}
    </div>
  );
}

const SERIES_STATUS = [
  { value: "WATCHING", label: "Assistindo" },
  { value: "PAUSED", label: "Pausada" },
  { value: "COMPLETED", label: "Concluída" },
  { value: "DROPPED", label: "Parei de assistir" },
] as const;

export function SeriesActions({ tmdbId, title, status }: { tmdbId: number; title: string; status: string | null }) {
  const { pending, run } = useAction();
  const tracking = status !== null && status !== "WANT_TO_WATCH";
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Status da série" className="flex flex-wrap gap-2">
        {SERIES_STATUS.map((s) => (
          <Button
            key={s.value}
            variant="outline"
            size="sm"
            aria-pressed={status === s.value}
            disabled={pending}
            onClick={() => run(() => actions.seriesStatusAction({ tmdbId, status: s.value }), `Status: ${s.label}`)}
            className={cn("h-9", status === s.value && "border-foreground bg-elevated")}
          >
            {status === s.value && <Check aria-hidden />} {s.label}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {!tracking && <WatchlistButton kind="tv" tmdbId={tmdbId} active={status === "WANT_TO_WATCH"} />}
        {tracking && (
          <ConfirmRemove
            label={`A série “${title}” e todos os episódios registrados (com notas e comentários) serão removidos da sua biblioteca.`}
            pending={pending}
            onConfirm={() => run(() => actions.removeRecordAction({ kind: "tv", tmdbId }), "Série removida")}
          />
        )}
      </div>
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
}: {
  tvId: number;
  season: number;
  episode: number;
  label: string;
  released: boolean;
  watch: { watchedAt: string; ratingHalfSteps: number | null; review: string | null } | null;
}) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();
  const ref = { tvId, season, episode };
  if (!released) return <span className="text-xs text-muted-foreground">Ainda não lançado</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        aria-pressed={!!watch}
        aria-label={watch ? `${label}: assistido. Desmarcar` : `Marcar ${label} como assistido`}
        disabled={pending}
        onClick={() => run(() => (watch ? actions.removeEpisodeAction(ref) : actions.saveEpisodeAction(ref)))}
        className={cn("h-9", watch && "border-watched bg-watched/15 text-watched hover:bg-watched/25")}
      >
        <Check aria-hidden /> {watch ? "Assistido" : "Assisti"}
      </Button>
      <Button size="sm" variant="ghost" className="h-9" onClick={() => setOpen(true)} aria-label={`Avaliar ou comentar ${label}`}>
        <Pencil aria-hidden /> {watch?.ratingHalfSteps != null ? "Editar nota" : "Avaliar"}
      </Button>
      {open && (
        <RecordDialog
          open={open}
          onOpenChange={setOpen}
          title={label}
          pending={pending}
          initial={{ watchedAt: watch?.watchedAt, rating: watch?.ratingHalfSteps != null ? watch.ratingHalfSteps / 2 : null, review: watch?.review ?? null }}
          onSave={(v) => run(() => actions.saveEpisodeAction({ ...ref, ...v }), "Episódio salvo", () => setOpen(false))}
        />
      )}
    </div>
  );
}

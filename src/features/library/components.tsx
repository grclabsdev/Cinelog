"use client";

import { Bookmark, BookmarkCheck, Check, Circle, CircleCheck, ListChecks, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { isNextControlFlow } from "@/lib/utils";
import { RatingInput } from "@/components/rating/rating-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import * as actions from "./actions";

type Result = { ok: true } | { ok: false; error: string };

/**
 * Ações com resposta otimista: `optimistic` muda a tela na hora, dentro da transição; se o servidor falhar,
 * o React descarta o estado otimista ao fim da transição e o aviso explica o que houve.
 */
function useAction() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<Result>, opts: { success?: string; after?: () => void; optimistic?: () => void } = {}) =>
    start(async () => {
      opts.optimistic?.();
      // Falha de rede: a transição termina, o otimista volta sozinho e o aviso diz que nada foi salvo.
      const res = await fn().catch((e): Result => {
        if (isNextControlFlow(e)) throw e;
        return { ok: false, error: "Sem conexão com o servidor. Nada foi salvo; tente de novo." };
      });
      if (!res.ok) return void toast.error(res.error);
      if (opts.success) toast.success(opts.success);
      opts.after?.();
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
  record: { watchedAt: string | null; ratingHalfSteps: number | null; review: string | null } | null;
  inWatchlist: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();
  const [watched, setWatched] = useOptimistic(!!record);
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        aria-pressed={watched}
        aria-busy={pending}
        onClick={() => !pending && setOpen(true)}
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
          onConfirm={() => run(() => actions.removeRecordAction({ kind: "movie", tmdbId }), { success: "Registro removido", optimistic: () => setWatched(false) })}
        />
      )}
      {open && (
        <RecordDialog
          open={open}
          onOpenChange={setOpen}
          title={title}
          pending={pending}
          initial={{ watchedAt: record?.watchedAt, rating: record?.ratingHalfSteps != null ? record.ratingHalfSteps / 2 : null, review: record?.review ?? null }}
          // Fecha na hora e mostra "Assistido"; se falhar, o estado volta e o aviso aparece.
          onSave={(v) => {
            setOpen(false);
            run(() => actions.saveMovieAction({ tmdbId, ...v }), { success: "Registro salvo", optimistic: () => setWatched(true) });
          }}
        />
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
    });
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {lastReleased && (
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
  watch: { watchedAt: string; ratingHalfSteps: number | null; review: string | null } | null;
  /** Episódios lançados antes deste e ainda sem registro: ao marcar, pergunta se eles também foram vistos. */
  earlierUnwatched?: number;
}) {
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState(false);
  const { pending, run } = useAction();
  const [watched, setWatched] = useOptimistic(!!watch);
  const ref = { tvId, season, episode };
  if (!released) return <span className="text-xs text-muted-foreground">Ainda não lançado</span>;
  const markOne = () => run(() => actions.saveEpisodeAction(ref), { optimistic: () => setWatched(true) });
  const markUpTo = () =>
    run(async () => {
      const r = await actions.markUpToAction(ref);
      if (r.ok) toast.success(r.count === 1 ? "1 episódio marcado" : `${r.count} episódios marcados`);
      return r;
    }, { optimistic: () => setWatched(true) });
  const toggle = () => {
    if (pending) return;
    if (watched) return run(() => actions.removeEpisodeAction(ref), { optimistic: () => setWatched(false) });
    if (earlierUnwatched > 0) return setAsk(true);
    markOne();
  };
  return (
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
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={`Avaliar ou comentar ${label}`}>
        <Pencil aria-hidden /> {watch?.ratingHalfSteps != null ? "Editar nota" : "Avaliar"}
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
      {open && (
        <RecordDialog
          open={open}
          onOpenChange={setOpen}
          title={label}
          pending={pending}
          initial={{ watchedAt: watch?.watchedAt, rating: watch?.ratingHalfSteps != null ? watch.ratingHalfSteps / 2 : null, review: watch?.review ?? null }}
          onSave={(v) => {
            setOpen(false);
            run(() => actions.saveEpisodeAction({ ...ref, ...v }), { success: "Episódio salvo", optimistic: () => setWatched(true) });
          }}
        />
      )}
    </div>
  );
}

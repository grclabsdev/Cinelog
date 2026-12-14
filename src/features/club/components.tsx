"use client";

import { Copy, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { searchAction } from "@/features/library/actions";
import { addSuggestionAction, createGroupAction, createInviteAction, updateGroupAction } from "./actions";

type Result = { ok: true; data?: unknown } | { ok: false; error: string };

function useRun() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<Result | void>, success?: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r && !r.ok) return void toast.error(r.error);
      if (success) toast.success(success);
      after?.();
      router.refresh();
    });
  return { pending, run };
}

/** Botão para uma server action já vinculada aos argumentos; `confirm` pede confirmação antes. */
export function ActionButton({
  action,
  success,
  confirm,
  children,
  ...props
}: { action: () => Promise<Result>; success?: string; confirm?: string } & Omit<React.ComponentProps<typeof Button>, "action" | "onClick">) {
  const { pending, run } = useRun();
  const [open, setOpen] = useState(false);
  const go = () => run(action, success, () => setOpen(false));
  return (
    <>
      <Button {...props} disabled={pending || props.disabled} onClick={() => (confirm ? setOpen(true) : go())}>
        {children}
      </Button>
      {confirm && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar</DialogTitle>
              <DialogDescription>{confirm}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button disabled={pending} onClick={go}>Confirmar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

/** Criar grupo (sem groupId) ou editar nome e descrição. */
export function GroupForm({ groupId, initial, onDone }: { groupId?: string; initial?: { name: string; description: string | null }; onDone?: () => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const { pending, run } = useRun();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => (groupId ? updateGroupAction(groupId, { name, description }) : createGroupAction({ name, description })), groupId ? "Grupo atualizado" : undefined, onDone);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="g-name">Nome do grupo</Label>
        <Input id="g-name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="g-desc">Descrição (opcional)</Label>
        <Textarea id="g-desc" maxLength={300} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <Button type="submit" disabled={pending}>{groupId ? "Salvar" : "Criar grupo"}</Button>
    </form>
  );
}

export function EditGroupButton({ groupId, initial }: { groupId: string; initial: { name: string; description: string | null } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>Editar grupo</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar grupo</DialogTitle>
          </DialogHeader>
          <GroupForm groupId={groupId} initial={initial} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

type Hit = { id: number; mediaType: "movie" | "tv"; title: string; year: string | null };

/** Busca no catálogo e sugere para a rodada aberta. */
export function SuggestPicker({ groupId }: { groupId: string }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const { pending, run } = useRun();
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    const t = setTimeout(async () => {
      const r = await searchAction({ query });
      if (!live) return;
      if (!r.ok) toast.error(r.error);
      else setHits(r.items.slice(0, 8));
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query]);

  return (
    <div className="space-y-2">
      <Label htmlFor="suggest-q">Sugerir um filme ou série</Label>
      <div className="relative">
        <Search aria-hidden className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input id="suggest-q" className="pl-8" placeholder="Buscar no catálogo…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {query.length >= 2 && hits.length > 0 && (
        <ul className="divide-y divide-subtle rounded-lg border border-subtle">
          {hits.map((h) => (
            <li key={`${h.mediaType}-${h.id}`} className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm">
              <span className="min-w-0 truncate">
                {h.title} <span className="text-muted-foreground">({[h.mediaType === "movie" ? "filme" : "série", h.year].filter(Boolean).join(", ")})</span>
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => run(() => addSuggestionAction(groupId, { kind: h.mediaType, tmdbId: h.id }), "Sugestão adicionada", () => setQ(""))}
              >
                Sugerir
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function InviteCreator({ groupId }: { groupId: string }) {
  const [expiry, setExpiry] = useState<"7" | "30" | "none">("7");
  const [url, setUrl] = useState<string | null>(null);
  const { pending, run } = useRun();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="inv-exp">Validade</label>
        <select id="inv-exp" value={expiry} onChange={(e) => setExpiry(e.target.value as typeof expiry)} className="h-8 rounded-md border border-input bg-input/30 px-2">
          <option value="7">7 dias</option>
          <option value="30">30 dias</option>
          <option value="none">Sem prazo</option>
        </select>
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            run(async () => {
              const r = await createInviteAction(groupId, expiry === "none" ? null : (Number(expiry) as 7 | 30));
              if (r.ok) setUrl(`${location.origin}${r.data}`);
              return r;
            })
          }
        >
          Gerar link de convite
        </Button>
      </div>
      {url && (
        <div className="space-y-1">
          <div className="flex gap-2">
            <Input readOnly value={url} aria-label="Link de convite" onFocus={(e) => e.currentTarget.select()} />
            <Button variant="outline" aria-label="Copiar convite" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Convite copiado"), () => toast.error("Não foi possível copiar"))}>
              <Copy aria-hidden />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">O link aparece só agora. Só quem já tem acesso ao CineLog consegue entrar pelo convite.</p>
        </div>
      )}
    </div>
  );
}

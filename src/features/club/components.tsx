"use client";

import { Copy, Ellipsis, Loader2, LogOut, Pencil, Plus, Search, UserPlus, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { isNextControlFlow } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { searchAction } from "@/features/library/actions";
import { addSuggestionAction, createGroupAction, createInviteAction, leaveGroupAction, removeMemberAction, revokeInviteAction, updateGroupAction } from "./actions";

type Result = { ok: true; data?: unknown } | { ok: false; error: string };

function useRun() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<Result | void>, success?: string, after?: () => void) =>
    start(async () => {
      const r = await fn().catch((e): Result => {
        if (isNextControlFlow(e)) throw e;
        return { ok: false, error: "Sem conexão com o servidor. Tente de novo." };
      });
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
      <Button {...props} loading={pending && !open} disabled={pending || props.disabled} onClick={() => (confirm ? setOpen(true) : go())}>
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
              <Button loading={pending} disabled={pending} onClick={go}>Confirmar</Button>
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
      <Button type="submit" loading={pending} disabled={pending}>{groupId ? "Salvar" : "Criar grupo"}</Button>
    </form>
  );
}

type Hit = { id: number; mediaType: "movie" | "tv"; title: string; year: string | null };

/** Busca no catálogo e sugere para a rodada aberta. */
export function SuggestPicker({ groupId, onDone }: { groupId: string; onDone?: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const { pending, run } = useRun();
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    const t = setTimeout(async () => {
      const r = await searchAction({ query }).catch(() => ({ ok: false as const, error: "Sem conexão com o servidor. Tente de novo." }));
      if (!live) return;
      setSearching(false);
      if (!r.ok) toast.error(r.error);
      else setHits(r.items.slice(0, 6));
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query]);

  return (
    <div className="space-y-2">
      <Label htmlFor="suggest-q" className="sr-only">Buscar filme ou série para sugerir</Label>
      <div className="relative">
        <Search aria-hidden className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input id="suggest-q" autoFocus className="h-12 pl-8 text-base" placeholder="Buscar no catálogo…" value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSearching(e.target.value.trim().length >= 2); // o efeito abaixo desliga ao receber a resposta
          }}
        />
        {searching && <Loader2 aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      <p aria-live="polite" className="sr-only">{searching ? "Buscando" : query.length >= 2 ? `${hits.length} resultados` : ""}</p>
      {query.length >= 2 && !searching && hits.length === 0 && <p className="text-sm text-muted-foreground">Nada encontrado para “{query}”.</p>}
      {query.length >= 2 && hits.length > 0 && (
        <ul className="divide-y divide-subtle border-y border-subtle">
          {hits.map((h) => (
            <li key={`${h.mediaType}-${h.id}`} className="flex items-center justify-between gap-2 py-1.5 text-sm">
              <span className="min-w-0 truncate">
                {h.title} <span className="text-muted-foreground">({[h.mediaType === "movie" ? "filme" : "série", h.year].filter(Boolean).join(", ")})</span>
              </span>
              <Button
                size="sm"
                variant="outline"
                loading={pending && adding === `${h.mediaType}-${h.id}`}
                disabled={pending}
                onClick={() => {
                  setAdding(`${h.mediaType}-${h.id}`);
                  run(() => addSuggestionAction(groupId, { kind: h.mediaType, tmdbId: h.id }), "Sugestão adicionada", () => {
                    setQ("");
                    onDone?.();
                  });
                }}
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
        <select id="inv-exp" value={expiry} onChange={(e) => setExpiry(e.target.value as typeof expiry)} className="h-10 rounded-md border border-input bg-transparent px-2">
          <option value="7">7 dias</option>
          <option value="30">30 dias</option>
          <option value="none">Sem prazo</option>
        </select>
        <Button
          size="sm"
          loading={pending}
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

/** Criar grupo num diálogo: a página de clubes não vira formulário. */
export function CreateGroupButton({ variant = "default" }: { variant?: "default" | "outline" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Plus aria-hidden /> Criar grupo
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo grupo</DialogTitle>
            <DialogDescription>Família, amigos, a turma do trabalho. Depois é só mandar o convite.</DialogDescription>
          </DialogHeader>
          <GroupForm onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SuggestButton({ groupId }: { groupId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden /> Sugerir título
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {/* Mais largo e ancorado no topo no desktop: a lista de resultados cresce sem rolar dentro do modal. */}
        <DialogContent className="sm:top-[12vh] sm:max-w-lg sm:translate-y-0">
          <DialogHeader>
            <DialogTitle>O que vocês deveriam ver?</DialogTitle>
          </DialogHeader>
          <SuggestPicker groupId={groupId} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

type Member = { userId: string; name: string; role: string; me: boolean };
type Invite = { id: string; label: string };

/** Convite, participantes, edição e saída ficam atrás de um botão e um menu: o grupo é sobre o filme, não sobre gestão. */
export function GroupMenu({
  groupId,
  isOwner,
  members,
  invites,
  initial,
}: {
  groupId: string;
  isOwner: boolean;
  members: Member[];
  invites: Invite[];
  initial: { name: string; description: string | null };
}) {
  const [open, setOpen] = useState<null | "invite" | "members" | "edit" | "leave">(null);
  const { pending, run } = useRun();
  const close = (o: boolean) => !o && setOpen(null);
  return (
    <div className="flex items-center gap-1">
      {isOwner && (
        <Button variant="outline" onClick={() => setOpen("invite")}>
          <UserPlus aria-hidden /> Convidar
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Mais opções do grupo" className={buttonVariants({ variant: "ghost", size: "icon" })}>
          <Ellipsis aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onClick={() => setOpen("members")}>
            <Users aria-hidden /> Participantes ({members.length})
          </DropdownMenuItem>
          {isOwner && (
            <DropdownMenuItem onClick={() => setOpen("edit")}>
              <Pencil aria-hidden /> Editar grupo
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setOpen("leave")}>
            <LogOut aria-hidden /> Sair do grupo
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "invite"} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chamar mais gente</DialogTitle>
            <DialogDescription>Gere um link e mande para quem já usa o CineLog.</DialogDescription>
          </DialogHeader>
          <InviteCreator groupId={groupId} />
          {invites.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground">Convites ativos ({invites.length})</summary>
              <ul className="mt-2 divide-y divide-subtle">
                {invites.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2 py-1.5">
                    <span className="text-xs text-muted-foreground">{i.label}</span>
                    <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => revokeInviteAction(groupId, i.id), "Convite revogado")} aria-busy={pending}>
                      Revogar
                    </Button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={open === "members"} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quem está no grupo</DialogTitle>
          </DialogHeader>
          <ul className="divide-y divide-subtle">
            {members.map((m) => (
              <li key={m.userId} className="flex min-h-12 items-center justify-between gap-3 py-1.5 text-sm">
                <span>
                  {m.name} {m.me && <span className="text-muted-foreground">(você)</span>} {m.role === "OWNER" && <span className="text-xs text-muted-foreground">· administra</span>}
                </span>
                {isOwner && !m.me && (
                  <ActionButton size="sm" variant="ghost" confirm={`Remover ${m.name} do grupo? Sugestões e voto da rodada aberta saem junto.`} action={() => removeMemberAction(groupId, m.userId)} success="Participante removido">
                    Remover
                  </ActionButton>
                )}
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "edit"} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar grupo</DialogTitle>
          </DialogHeader>
          <GroupForm groupId={groupId} initial={initial} onDone={() => setOpen(null)} />
        </DialogContent>
      </Dialog>

      <Dialog open={open === "leave"} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sair do grupo?</DialogTitle>
            <DialogDescription>
              {isOwner
                ? "A administração passa para o participante mais antigo (ou o grupo é arquivado, se não houver ninguém)."
                : "Você precisará de um novo convite para voltar."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(null)}>Ficar</Button>
            <Button className="bg-danger text-background hover:bg-danger/85" loading={pending} disabled={pending} onClick={() => run(() => leaveGroupAction(groupId))}>
              Sair
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

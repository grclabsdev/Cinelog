"use client";

import { Copy, Share2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatRating } from "@/lib/domain/rating";
import { createShareAction, revokeShareAction } from "./actions";

type Props = {
  resourceType: "MOVIE" | "TV" | "TOP_LIFETIME" | "TOP_YEARLY";
  resourceId: string;
  /** O que o link mostra: título e, se o dono marcar, nota/comentário. */
  preview: { title: string; items?: { title: string; ratingHalfSteps: number | null }[]; ratingHalfSteps?: number | null; review?: string | null };
};

const EXPIRY = [
  { value: "7", label: "7 dias" },
  { value: "30", label: "30 dias" },
  { value: "none", label: "Sem prazo" },
] as const;

export function ShareButton({ resourceType, resourceId, preview }: Props) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(false);
  const [review, setReview] = useState(false);
  const [expiry, setExpiry] = useState<(typeof EXPIRY)[number]["value"]>("7");
  const [url, setUrl] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const canReview = resourceType === "MOVIE" && !!preview.review;
  const r = (h: number | null | undefined) => (rating && h != null ? ` · ${formatRating(h)}★` : "");

  const create = () =>
    start(async () => {
      const res = await createShareAction({
        resourceType,
        resourceId,
        includeRating: rating,
        includeReview: canReview && review,
        expiresInDays: expiry === "none" ? null : (Number(expiry) as 7 | 30),
      });
      if (!res.ok) return void toast.error(res.error);
      setUrl(`${location.origin}${res.path}`);
    });

  return (
    <>
      <Button variant="outline" onClick={() => { setUrl(null); setOpen(true); }}>
        <Share2 aria-hidden /> Compartilhar
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Compartilhar {preview.title}</DialogTitle>
            <DialogDescription>Qualquer pessoa com o link verá o que está na pré-visualização. Nada da sua conta é incluído.</DialogDescription>
          </DialogHeader>

          {url ? (
            <div className="space-y-3">
              <p className="text-sm">Link criado. Ele só aparece agora; guarde ou envie em seguida.</p>
              <div className="flex gap-2">
                <Input readOnly value={url} aria-label="Link de compartilhamento" onFocus={(e) => e.currentTarget.select()} />
                <Button
                  variant="outline"
                  aria-label="Copiar link"
                  onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Link copiado"), () => toast.error("Não foi possível copiar"))}
                >
                  <Copy aria-hidden />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Você pode revogar o link a qualquer momento no Perfil.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <fieldset className="space-y-2 text-sm">
                <legend className="sr-only">Opções</legend>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="size-4" checked={rating} onChange={(e) => setRating(e.target.checked)} /> Incluir minha nota
                </label>
                {canReview && (
                  <label className="flex items-center gap-2">
                    <input type="checkbox" className="size-4" checked={review} onChange={(e) => setReview(e.target.checked)} /> Incluir meu comentário
                  </label>
                )}
                {canReview && review && (
                  <p role="alert" className="rounded-md border border-rating/40 bg-rating/10 p-2 text-xs">
                    Seu comentário ficará visível para qualquer pessoa que tiver o link.
                  </p>
                )}
                <label className="flex items-center gap-2">
                  Validade
                  <select value={expiry} onChange={(e) => setExpiry(e.target.value as typeof expiry)} className="h-8 rounded-md border border-input bg-input/30 px-2">
                    {EXPIRY.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </label>
              </fieldset>

              <section aria-label="Pré-visualização" className="space-y-1 rounded-lg border border-subtle bg-elevated p-3 text-sm">
                <p className="text-xs text-muted-foreground uppercase">Pré-visualização</p>
                {preview.items ? (
                  <ol className="list-decimal space-y-0.5 pl-5">
                    {preview.items.map((i) => <li key={i.title}>{i.title}{r(i.ratingHalfSteps)}</li>)}
                  </ol>
                ) : (
                  <>
                    <p className="font-medium">{preview.title} <span className="text-muted-foreground">(pôster, ano e sinopse)</span></p>
                    {rating && <p>Nota: {preview.ratingHalfSteps != null ? `${formatRating(preview.ratingHalfSteps)}★` : "sem nota"}</p>}
                    {canReview && review && <p className="whitespace-pre-line text-muted-foreground">“{preview.review}”</p>}
                  </>
                )}
              </section>
              <DialogFooter>
                <Button disabled={pending} onClick={create}>Criar link</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function RevokeShareButton({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-label={`Revogar link de ${label}`}
      onClick={() =>
        start(async () => {
          const r = await revokeShareAction(id);
          if (!r.ok) return void toast.error(r.error);
          toast.success("Link revogado");
          router.refresh();
        })
      }
    >
      <Trash2 aria-hidden /> Revogar
    </Button>
  );
}

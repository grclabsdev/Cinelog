"use client";

import { Copy, Share2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type ActionResult, useAction } from "@/lib/use-action";

type Outcome = "shared" | "cancelled" | "unavailable";

/** Abre o painel de compartilhamento do aparelho (WhatsApp, Teams, e-mail…). */
async function openShareSheet(data: { title: string; text: string; url: string }): Promise<Outcome> {
  if (!navigator.share) return "unavailable";
  try {
    await navigator.share(data);
    return "shared";
  } catch (e) {
    // AbortError: a pessoa fechou o painel. NotAllowedError: o navegador exige um toque novo depois da espera pelo servidor.
    return (e as Error).name === "AbortError" ? "cancelled" : "unavailable";
  }
}

/**
 * Cria o link no servidor e já abre o painel nativo. O carregamento cobre só a criação: alguns aparelhos nunca avisam que
 * o painel foi fechado, então `link` já fica pronto por trás dele, para tentar de novo ou copiar.
 */
export function useShareLink({ title, text, onShared }: { title: string; text: string; onShared: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const { status, run } = useAction();
  // Fechou o diálogo ou saiu da página enquanto o link era criado: o painel não abre sozinho depois.
  const visible = useRef<HTMLSpanElement>(null);

  const open = async (link: string) => {
    const outcome = await openShareSheet({ title, text, url: link });
    if (outcome === "shared") {
      toast.success("Compartilhado");
      onShared();
    }
    return outcome;
  };

  const share = (create: () => Promise<{ ok: true; path: string } | Extract<ActionResult, { ok: false }>>) =>
    run(async () => {
      const res = await create();
      if (!res.ok) return res;
      const link = `${location.origin}${res.path}`;
      setUrl(link);
      if (visible.current?.getClientRects().length) void open(link);
      return res;
    });

  const link = url && (
    <div className="space-y-4">
      <p className="text-sm">Link criado. Ele só aparece agora; guarde ou envie em seguida.</p>
      {"share" in navigator && (
        <Button className="w-full" onClick={async () => (await open(url)) === "unavailable" && toast.error("O painel não abriu. Copie o link abaixo.")}>
          <Share2 aria-hidden /> Escolher para onde enviar
        </Button>
      )}
      <div className="flex gap-2">
        <Input readOnly value={url} aria-label="Link para compartilhar" onFocus={(e) => e.currentTarget.select()} />
        <Button
          variant="outline"
          aria-label="Copiar link"
          onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Link copiado"), () => toast.error("Não foi possível copiar"))}
        >
          <Copy aria-hidden />
        </Button>
      </div>
    </div>
  );
  return { status, share, link, marker: <span ref={visible} aria-hidden className="sr-only" />, reset: () => setUrl(null) };
}

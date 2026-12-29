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

/** Cria o link no servidor e já abre o painel nativo. Se ele não abrir ou for fechado, `link` fica para tentar de novo ou copiar. */
export function useShareLink({ title, text, onShared }: { title: string; text: string; onShared: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const outcome = useRef<Outcome>("unavailable");
  const { status, run } = useAction();

  const share = (create: () => Promise<{ ok: true; path: string } | Extract<ActionResult, { ok: false }>>) =>
    run(
      async () => {
        const res = await create();
        if (!res.ok) return res;
        const link = `${location.origin}${res.path}`;
        outcome.current = await openShareSheet({ title, text, url: link });
        if (outcome.current !== "shared") setUrl(link);
        return res;
      },
      { hold: () => outcome.current === "shared", after: () => outcome.current === "shared" && onShared() },
    );

  const link = url && (
    <div className="space-y-4">
      <p className="text-sm">Link criado. Ele só aparece agora; guarde ou envie em seguida.</p>
      {"share" in navigator && (
        <Button className="w-full" onClick={async () => (await openShareSheet({ title, text, url })) === "shared" && onShared()}>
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
  return { status, share, link, reset: () => setUrl(null) };
}

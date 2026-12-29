"use client";

import { BellRing } from "lucide-react";
import { useState, useSyncExternalStore, useTransition } from "react";
import { SubmitButton } from "@/components/ui/submit-button";
import { untilLeaving } from "@/lib/leaving";
import { savePushSubscriptionAction } from "@/features/access/actions";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function base64UrlToBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type State = "checking" | "unsupported" | "idle" | "denied" | "done" | "error";

const noop = () => () => {};
function readSupport(): State {
  const supported = !!VAPID && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  return !supported ? "unsupported" : Notification.permission === "denied" ? "denied" : "idle";
}

/**
 * Ativação de push só após clique explícito (PRD §3.6, §5.2). Negar nunca bloqueia nada:
 * o e-mail continua sendo o canal de entrega.
 */
export function PushOptIn({ variant }: { variant: "prelogin" | "user" }) {
  const support = useSyncExternalStore(noop, readSupport, () => "checking" as const);
  const [result, setState] = useState<State | null>(null);
  const state = result ?? support;
  const [consent, setConsent] = useState(false);
  const [pending, start] = useTransition();

  const subscribe = async () => {
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setState("denied");
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(VAPID!) }));
      const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const res = await savePushSubscriptionAction({
        endpoint: json.endpoint,
        keys: json.keys,
        consentCodeInNotification: variant === "prelogin" && consent,
        userAgent: navigator.userAgent.slice(0, 300),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  };
  const enable = () => start(() => untilLeaving(subscribe()));

  if (state === "checking") return null;
  if (state === "unsupported")
    return <p className="text-sm text-muted-foreground">Este navegador não oferece notificações push. Você receberá tudo por e-mail.</p>;
  if (state === "denied")
    return <p className="text-sm text-muted-foreground">Notificações desativadas neste dispositivo. Sem problema: o e-mail continua funcionando.</p>;
  if (state === "done")
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-watched">
        <BellRing aria-hidden className="size-4" /> Notificações ativadas neste dispositivo.
      </p>
    );

  return (
    <div className="space-y-4 border-y border-subtle py-4">
      {variant === "prelogin" && (
        <>
          <p className="text-sm text-muted-foreground">
            Receba um aviso neste dispositivo quando seu acesso for aprovado. O texto da notificação pode aparecer na tela bloqueada.
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[var(--status-watchlist)]" />
            <span>Pode mostrar meu código de acesso no texto da notificação (sem isso, o código vai só por e-mail).</span>
          </label>
        </>
      )}
      <SubmitButton onClick={enable} status={pending ? "pending" : undefined} variant="outline" className="w-full sm:w-auto">
        <BellRing aria-hidden /> {variant === "prelogin" ? "Ativar notificações para receber meu código" : "Ativar notificações neste dispositivo"}
      </SubmitButton>
      {state === "error" && <p role="alert" className="text-sm text-danger">Não foi possível ativar agora. Tente de novo mais tarde.</p>}
    </div>
  );
}

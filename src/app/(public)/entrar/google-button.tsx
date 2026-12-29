"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

const ERRORS: Record<string, string> = {
  acesso: "Esta conta Google não tem acesso liberado agora. Se você já pediu, aguarde a aprovação (ou peça um código novo, se o seu venceu). Se ainda não pediu, solicite acesso.",
};

/** Com `devUsers` (só no ambiente local), os botões de contas de teste ocupam o lugar do Google. */
export function GoogleSignIn({ devUsers }: { devUsers?: { id: string; name: string }[] }) {
  const params = useSearchParams();
  const [loading, setLoading] = useState(false);
  const errorKey = params.get("erro") ?? (params.get("error") ? "acesso" : null);
  const next = params.get("next");
  // Só caminhos de convite: nada de redirecionamento aberto.
  const callbackURL = next && /^\/app\/clube\/convite\/[\w-]{20,100}$/.test(next) ? next : "/app";
  const error = errorKey ? (ERRORS[errorKey] ?? ERRORS.acesso) : null;

  const alert = error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm">{error}</p>;

  if (devUsers) {
    return (
      <div className="space-y-4">
        {alert}
        <p className="text-sm text-muted-foreground">Ambiente de teste: entre sem Google.</p>
        {devUsers.map((u) => (
          <Button
            key={u.id}
            size="lg"
            variant="outline"
            className="h-12 w-full"
            disabled={loading}
            onClick={async () => {
              setLoading(true);
              const { error: failed } = await authClient.$fetch("/dev/sign-in", { method: "POST", body: { user: u.id } });
              window.location.assign(failed ? "/entrar?erro=acesso" : callbackURL);
            }}
          >
            Entrar como {u.name}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {alert}
      <Button
        size="lg"
        className="h-12 w-full"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          await authClient.signIn.social({ provider: "google", callbackURL, errorCallbackURL: "/entrar?erro=acesso" });
        }}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4"><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1a6.18 6.18 0 0 1 0-12.36c1.76 0 2.94.75 3.62 1.4l2.47-2.38C16.5 3.35 14.46 2.4 12 2.4a9.6 9.6 0 1 0 0 19.2c5.54 0 9.21-3.9 9.21-9.38 0-.63-.07-1.1-.16-1.58z" /></svg>
        {loading ? "Abrindo o Google…" : "Entrar com Google"}
      </Button>
    </div>
  );
}

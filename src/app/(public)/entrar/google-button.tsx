"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

/** Com `devUsers` (só no ambiente local), os botões de contas de teste ocupam o lugar do Google. */
export function GoogleSignIn({ devUsers }: { devUsers?: { id: string; name: string }[] }) {
  const params = useSearchParams();
  const [loading, setLoading] = useState(false);
  const next = params.get("next");
  // Só caminhos de convite: nada de redirecionamento aberto.
  const callbackURL = next && /^\/app\/clube\/convite\/[\w-]{20,100}$/.test(next) ? next : "/app";

  if (devUsers) {
    return (
      <div className="space-y-4">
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
              const { error: failed } = await authClient.$fetch<unknown, { code?: string }>("/dev/sign-in", { method: "POST", body: { user: u.id } });
              window.location.assign(failed ? `/acesso?error=${failed.code ?? ""}` : callbackURL);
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
      <Button
        size="lg"
        className="h-12 w-full"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          await authClient.signIn.social({ provider: "google", callbackURL });
        }}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4"><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1a6.18 6.18 0 0 1 0-12.36c1.76 0 2.94.75 3.62 1.4l2.47-2.38C16.5 3.35 14.46 2.4 12 2.4a9.6 9.6 0 1 0 0 19.2c5.54 0 9.21-3.9 9.21-9.38 0-.63-.07-1.1-.16-1.58z" /></svg>
        {loading ? "Abrindo o Google…" : "Entrar com Google"}
      </Button>
    </div>
  );
}

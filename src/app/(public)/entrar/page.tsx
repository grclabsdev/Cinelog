import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DEV_USERS, devLoginEnabled } from "@/lib/auth/dev-login";
import { GoogleSignIn } from "./google-button";

export const metadata: Metadata = { title: "Entrar" };

export default function Entrar() {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 py-8 sm:py-12">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Entrar</h1>
        <p className="text-muted-foreground">Use a conta Google do e-mail aprovado. No primeiro acesso, o app pede o código que chegou por e-mail.</p>
      </div>
      <Suspense>
        <GoogleSignIn devUsers={devLoginEnabled() ? DEV_USERS.map(({ id, name }) => ({ id, name })) : undefined} />
      </Suspense>
      <p className="text-sm text-muted-foreground">
        Ainda não tem acesso?{" "}
        <Link href="/solicitar-acesso" className="text-watchlist underline-offset-4 hover:underline">Solicite aqui</Link>.
      </p>
    </div>
  );
}

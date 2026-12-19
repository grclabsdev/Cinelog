import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SignOutButton } from "@/features/profile/components";
import { normalizeEmail } from "@/lib/domain/access-code";
import { requireAuthenticatedUser } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { AccessSteps } from "../access-steps";
import { RedeemForm } from "./redeem-form";

export const metadata: Metadata = { title: "Ativar acesso" };

async function Activation() {
  const user = await requireAuthenticatedUser();
  const req = await prisma.accessRequest.findUnique({ where: { emailNormalized: normalizeEmail(user.email) }, select: { status: true } });
  if (user.role === "ADMIN" || req?.status === "ACTIVATED") redirect("/app");
  return (
    <>
      <p className="text-muted-foreground">
        Conectado como <span className="break-all text-foreground">{user.email}</span>. Digite o código de 8 caracteres que chegou por e-mail.
      </p>
      {req?.status === "EXPIRED" && (
        <p role="status" className="rounded-lg border border-rating/30 bg-rating/10 p-3 text-sm">
          Seu código venceu (vale 7 dias). Peça um novo ao administrador; o código antigo deixa de funcionar quando o novo é emitido.
        </p>
      )}
      <RedeemForm />
      {/* Quem entrou com a conta Google errada precisa de uma saída daqui. */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-5 text-sm text-muted-foreground">
        <span>Não é esta conta?</span>
        <SignOutButton />
      </div>
    </>
  );
}

export default function Ativar() {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 py-8 sm:py-12">
      <AccessSteps current={3} />
      <h1 className="text-3xl font-bold">Ativar acesso</h1>
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <Activation />
      </Suspense>
    </div>
  );
}

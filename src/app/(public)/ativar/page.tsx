import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { normalizeEmail } from "@/lib/domain/access-code";
import { requireAuthenticatedUser } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { RedeemForm } from "./redeem-form";

export const metadata: Metadata = { title: "Ativar acesso" };

async function Activation() {
  const user = await requireAuthenticatedUser();
  const req = await prisma.accessRequest.findUnique({ where: { emailNormalized: normalizeEmail(user.email) }, select: { status: true } });
  if (user.role === "ADMIN" || req?.status === "ACTIVATED") redirect("/app");
  return (
    <>
      <p className="text-muted-foreground">
        Conectado como <span className="text-foreground">{user.email}</span>. Informe o código de 8 caracteres que você recebeu.
      </p>
      <RedeemForm />
    </>
  );
}

export default function Ativar() {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 py-12">
      <h1 className="text-3xl font-bold">Ativar acesso</h1>
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <Activation />
      </Suspense>
    </div>
  );
}

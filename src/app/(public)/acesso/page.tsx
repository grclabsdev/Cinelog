import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyArt, type EmptyArtKind } from "@/components/art/empty-art";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AccessSteps } from "../access-steps";

export const metadata: Metadata = { title: "Acesso", robots: { index: false } };

type Notice = { step?: 1 | 2; art: EmptyArtKind; title: string; text: string; note?: string; href: string; action: string };

/** Por que o login com Google não abriu o app; os códigos vêm de `accessDenial`. */
const NOTICES: Record<string, Notice> = {
  access_pending: {
    step: 2,
    art: "sala",
    title: "Seu pedido está em análise",
    text: "Assim que o administrador aprovar, você recebe por e-mail um código de 8 caracteres. Depois é só entrar de novo com esta conta e digitar o código.",
    note: "Não achou o e-mail? Confira também a caixa de spam.",
    href: "/entrar",
    action: "Já recebi o código",
  },
  access_expired: {
    step: 1,
    art: "pipoca",
    title: "Seu código venceu",
    text: "O código vale por 7 dias. Peça acesso de novo com o mesmo e-mail e, depois da aprovação, você recebe outro.",
    href: "/solicitar-acesso",
    action: "Pedir um novo código",
  },
  access_not_granted: {
    step: 1,
    art: "sala",
    title: "Esta conta ainda não tem acesso",
    text: "O CineLog é só para convidados. Peça acesso com o e-mail da sua conta Google e aguarde o código de ativação.",
    href: "/solicitar-acesso",
    action: "Solicitar acesso",
  },
};

const FAILED: Notice = {
  art: "refri",
  title: "Não foi possível entrar",
  text: "O login com o Google foi cancelado ou não terminou. Tente de novo.",
  href: "/entrar",
  action: "Tentar de novo",
};

async function AccessNotice({ searchParams }: { searchParams: PageProps<"/acesso">["searchParams"] }) {
  const { error } = await searchParams;
  const notice = typeof error === "string" && Object.hasOwn(NOTICES, error) ? NOTICES[error] : FAILED;
  return (
    <>
      {notice.step && <AccessSteps current={notice.step} />}
      <EmptyArt kind={notice.art} className="mx-auto w-48 sm:w-56" />
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold text-balance">{notice.title}</h1>
        <p className="text-pretty text-muted-foreground">{notice.text}</p>
      </div>
      {notice.note && <p className="border-y border-subtle py-4 text-center text-sm text-muted-foreground">{notice.note}</p>}
      <Link href={notice.href} className={buttonVariants({ size: "lg", className: "h-12 w-full" })}>
        {notice.action}
      </Link>
      {notice.step && (
        <p className="text-center text-sm text-muted-foreground">
          Entrou com a conta errada?{" "}
          <Link href="/entrar" className="text-watchlist underline-offset-4 hover:underline">Usar outra conta</Link>
        </p>
      )}
    </>
  );
}

export default function Acesso({ searchParams }: PageProps<"/acesso">) {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 py-8 sm:py-12">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AccessNotice searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { PushOptIn } from "@/components/pwa/push-opt-in";
import { buttonVariants } from "@/components/ui/button";
import { PreferencesSection } from "@/features/preferences/preferences-section";
import { RevokeShareButton } from "@/features/share/share-dialog";
import { NameForm, RemoveDeviceButton, SignOutButton } from "@/features/profile/components";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { listShareLinks } from "@/server/services/share";

export const metadata: Metadata = { title: "Perfil" };

function deviceName(ua: string | null) {
  if (!ua) return "Dispositivo";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Navegador";
  return [browser, os].filter(Boolean).join(" · ");
}

export default async function Perfil() {
  "use cache: private";
  cacheLife("app");
  const user = await requireActiveAccess();
  const [devices, shares] = await Promise.all([
    prisma.pushSubscription.findMany({ where: { userId: user.id, revokedAt: null }, orderBy: { createdAt: "desc" } }),
    listShareLinks(user.id),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader title="Perfil">
        <SignOutButton />
      </PageHeader>

      <section className="space-y-4 border-t border-subtle pt-6">
        <NameForm initial={user.name} />
        <div className="space-y-1">
          <p className="text-sm font-medium">E-mail Google</p>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
      </section>

      <section className="space-y-4 border-t border-subtle pt-6">
        <h2 className="text-xl font-bold">Preferências</h2>
        <PreferencesSection userId={user.id} />
      </section>

      <section className="space-y-4 border-t border-subtle pt-6">
        <h2 className="text-xl font-bold">Seus dados</h2>
        <p className="text-sm text-muted-foreground">Baixe uma cópia de tudo o que você registrou: biblioteca, notas, comentários, episódios, Top 10 e preferências (JSON).</p>
        {/* Link comum: é um download, não uma navegação do app */}
        <a href="/api/exportar" download className={buttonVariants({ variant: "outline" })}>Exportar meus dados</a>
      </section>

      <section className="space-y-4 border-t border-subtle pt-6">
        <h2 className="text-xl font-bold">Links compartilhados</h2>
        {shares.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum link ativo. Crie um pelo botão Compartilhar de um título ou do Top 10.</p>
        ) : (
          <ul className="divide-y divide-subtle border-y border-subtle">
            {shares.map((l) => (
              <li key={l.id} className="has-data-dismissed:hidden flex items-center justify-between gap-4 py-2 text-sm">
                <span>
                  {l.label}
                  <span className="block text-xs text-muted-foreground">
                    {[l.includeRating && "com nota", l.includeReview && "com comentário", l.expiresAt ? `expira em ${l.expiresAt.toLocaleDateString("pt-BR")}` : "sem prazo"].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <RevokeShareButton id={l.id} label={l.label} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4 border-t border-subtle pt-6">
        <h2 className="text-xl font-bold">Notificações</h2>
        <PushOptIn variant="user" />
        {devices.length > 0 && (
          <ul className="divide-y divide-subtle border-y border-subtle">
            {devices.map((d) => (
              <li key={d.id} className="has-data-dismissed:hidden flex items-center justify-between gap-4 py-2 text-sm">
                <span>
                  {deviceName(d.userAgent)}
                  <span className="block text-xs text-muted-foreground">desde {d.createdAt.toLocaleDateString("pt-BR")}</span>
                </span>
                <RemoveDeviceButton id={d.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {user.role === "ADMIN" && (
        <Link href="/admin" className={buttonVariants({ variant: "outline" })}>Painel administrativo</Link>
      )}
    </div>
  );
}

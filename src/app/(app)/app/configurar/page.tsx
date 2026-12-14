import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PushOptIn } from "@/components/pwa/push-opt-in";
import { PreferencesSection } from "@/features/preferences/preferences-section";
import { NameForm } from "@/features/profile/components";
import { requireActiveAccess } from "@/server/authorization/guards";

export const metadata: Metadata = { title: "Configuração inicial" };

/** Onboarding guiado (PRD §5.8): pode ser pulado e retomado pelo aviso no Início ou pelo Perfil. */
export default async function Configurar() {
  const user = await requireActiveAccess();
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader title="Vamos configurar seu CineLog" description="Leva um minuto. Dá para mudar tudo depois no Perfil." />
      <section className="space-y-3 rounded-xl border border-subtle bg-surface p-5">
        <h2 className="font-semibold">1. Como devemos te chamar?</h2>
        <NameForm initial={user.name} />
      </section>
      <section className="space-y-3 rounded-xl border border-subtle bg-surface p-5">
        <h2 className="font-semibold">2. Notificações neste dispositivo</h2>
        <PushOptIn variant="user" />
      </section>
      <section className="space-y-3 rounded-xl border border-subtle bg-surface p-5">
        <h2 className="font-semibold">3. Plataformas, recomendações e gêneros</h2>
        <PreferencesSection userId={user.id} onboarding />
      </section>
    </div>
  );
}

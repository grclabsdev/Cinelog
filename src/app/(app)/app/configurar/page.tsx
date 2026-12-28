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
      <section className="space-y-4 border-t border-subtle pt-6">
        <h2 className="text-xl font-bold">1. Como devemos te chamar?</h2>
        <p className="text-sm text-muted-foreground">Aparece para os membros dos seus grupos do Clube. Salve antes de seguir.</p>
        <NameForm initial={user.name} />
      </section>
      <section className="space-y-4 border-t border-subtle pt-6">
        <h2 className="text-xl font-bold">2. Notificações neste dispositivo</h2>
        <PushOptIn variant="user" />
      </section>
      <section className="space-y-4 border-t border-subtle pt-6">
        <h2 className="text-xl font-bold">3. Plataformas, recomendações e gêneros</h2>
        <PreferencesSection userId={user.id} onboarding />
      </section>
    </div>
  );
}

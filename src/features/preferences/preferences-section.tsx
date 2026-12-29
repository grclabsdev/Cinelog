import { getGenres, getRegionProviders } from "@/server/integrations/tmdb";
import { getPreferences } from "@/server/services/preferences";
import { Button } from "@/components/ui/button";
import { skipOnboardingAction } from "./actions";
import { PreferencesForm } from "./preferences-form";

/** Carrega dados do servidor para o formulário de preferências (Perfil e onboarding). */
export async function PreferencesSection({ userId, onboarding }: { userId: string; onboarding?: boolean }) {
  const { pref, providerIds, genres } = await getPreferences(userId);
  const catalog = await Promise.all([getRegionProviders(pref.region), getGenres()]).catch(() => null);
  if (!catalog) {
    return (
      <div className="space-y-4">
        <p role="status" className="text-sm text-muted-foreground">O catálogo está indisponível agora; não dá para listar plataformas e gêneros. Tente mais tarde.</p>
        {/* Sem catálogo não há formulário: o onboarding precisa de uma saída para não travar o aviso no Início. */}
        {onboarding && (
          <form action={skipOnboardingAction}>
            <Button type="submit" variant="outline">Pular por agora</Button>
          </form>
        )}
      </div>
    );
  }
  const [providers, genreList] = catalog;
  const timezones = Intl.supportedValuesOf("timeZone");
  return (
    <PreferencesForm
      onboarding={onboarding}
      providers={providers.map(({ id, name, logoPath }) => ({ id, name, logoPath }))}
      genres={genreList}
      timezones={timezones.includes(pref.timezone) ? timezones : [pref.timezone, ...timezones]}
      initial={{
        providerIds,
        mode: pref.availabilityMode,
        genres: genres.map((g) => ({ genreId: g.genreId, type: g.preferenceType })),
        timezone: pref.timezone,
      }}
    />
  );
}

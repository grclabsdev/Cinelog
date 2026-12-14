import { getGenres, getRegionProviders } from "@/server/integrations/tmdb";
import { getPreferences } from "@/server/services/preferences";
import { PreferencesForm } from "./preferences-form";

/** Carrega dados do servidor para o formulário de preferências (Perfil e onboarding). */
export async function PreferencesSection({ userId, onboarding }: { userId: string; onboarding?: boolean }) {
  const { pref, providerIds, genres } = await getPreferences(userId);
  const catalog = await Promise.all([getRegionProviders(pref.region), getGenres()]).catch(() => null);
  if (!catalog) {
    return <p role="status" className="text-sm text-muted-foreground">O catálogo está indisponível agora; não dá para listar plataformas e gêneros. Tente mais tarde.</p>;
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

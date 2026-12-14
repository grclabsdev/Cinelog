import "server-only";
import type { AvailabilityMode, GenrePreferenceType } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { getRegionProviders } from "@/server/integrations/tmdb";

export async function getPreferences(userId: string) {
  const [pref, platforms, genres] = await Promise.all([
    prisma.userPreference.upsert({ where: { userId }, create: { userId }, update: {} }),
    prisma.userPlatform.findMany({ where: { userId }, include: { streamingProvider: true } }),
    prisma.userGenrePreference.findMany({ where: { userId } }),
  ]);
  return {
    pref,
    providerIds: platforms.filter((p) => p.streamingProvider.region === pref.region).map((p) => p.streamingProvider.tmdbProviderId),
    genres,
  };
}

/** Salva plataformas, modo de disponibilidade, gêneros e fuso numa transação (PRD §11, §16). */
export async function savePreferences(
  userId: string,
  input: {
    providerIds: number[];
    availabilityMode: AvailabilityMode;
    genres: { genreId: number; type: GenrePreferenceType }[];
    timezone: string;
    finishOnboarding: boolean;
  },
) {
  const { region } = await prisma.userPreference.upsert({ where: { userId }, create: { userId }, update: {} });
  // Só aceita provedores que o TMDB lista para a região (PRD §11.1: tabela mapeada aos IDs do TMDB).
  const known = new Map((await getRegionProviders(region)).map((p) => [p.id, p]));
  const chosen = [...new Set(input.providerIds)].filter((id) => known.has(id));

  const rows = await Promise.all(
    chosen.map((id) => {
      const p = known.get(id)!;
      return prisma.streamingProvider.upsert({
        where: { tmdbProviderId_region: { tmdbProviderId: id, region } },
        create: { tmdbProviderId: id, region, name: p.name, logoPath: p.logoPath },
        update: { name: p.name, logoPath: p.logoPath, active: true },
      });
    }),
  );

  await prisma.$transaction([
    prisma.userPlatform.deleteMany({ where: { userId } }),
    prisma.userPlatform.createMany({ data: rows.map((r) => ({ userId, streamingProviderId: r.id })) }),
    prisma.userGenrePreference.deleteMany({ where: { userId } }),
    prisma.userGenrePreference.createMany({ data: input.genres.map((g) => ({ userId, genreId: g.genreId, preferenceType: g.type })) }),
    prisma.userPreference.update({
      where: { userId },
      data: {
        availabilityMode: input.availabilityMode,
        timezone: input.timezone,
        ...(input.finishOnboarding ? { onboardingDoneAt: new Date() } : {}),
      },
    }),
  ]);
}

export async function skipOnboarding(userId: string) {
  await prisma.userPreference.upsert({ where: { userId }, create: { userId, onboardingDoneAt: new Date() }, update: { onboardingDoneAt: new Date() } });
}

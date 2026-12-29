"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireActiveAccess } from "@/server/authorization/guards";
import { savePreferences, skipOnboarding } from "@/server/services/preferences";

const schema = z.object({
  providerIds: z.array(z.number().int().positive()).max(100),
  availabilityMode: z.enum(["OWN_PLATFORMS_ONLY", "ALLOW_OTHER_PLATFORMS"]),
  genres: z.array(z.object({ genreId: z.number().int().positive(), type: z.enum(["INCLUDE", "EXCLUDE"]) })).max(60),
  timezone: z.string().refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz), "Fuso horário inválido."),
  finishOnboarding: z.boolean().default(false),
});

export async function savePreferencesAction(input: z.input<typeof schema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireActiveAccess();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  try {
    await savePreferences(user.id, parsed.data);
  } catch {
    return { ok: false, error: "Não foi possível salvar agora (catálogo indisponível?). Tente de novo." };
  }
  revalidatePath("/app/perfil");
  revalidatePath("/app/recomendacoes");
  if (parsed.data.finishOnboarding) redirect("/app");
  return { ok: true };
}

export async function skipOnboardingAction() {
  const user = await requireActiveAccess();
  await skipOnboarding(user.id);
  revalidatePath("/app");
  redirect("/app");
}

"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/server/db";
import { getSessionUser, requireAuthenticatedUser } from "@/server/authorization/guards";
import { createAccessRequest, redeemAccessCode } from "@/server/services/access";
import { sign, unsign } from "@/server/services/security";
import { accessRequestSchema, pushSubscriptionSchema, redeemSchema } from "./schemas";

const PRELOGIN_COOKIE = "cl_access_req";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function requestAccessAction(input: z.infer<typeof accessRequestSchema>): Promise<ActionResult> {
  const parsed = accessRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const result = await createAccessRequest(parsed.data.email);
  if (!result.ok) return result;
  if (result.requestId) {
    // Cookie assinado e httpOnly: só este navegador pode vincular push à solicitação que acabou de abrir.
    (await cookies()).set(PRELOGIN_COOKIE, sign(result.requestId), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60, path: "/",
    });
  }
  return { ok: true };
}

/** Salva inscrição push. Pré-login: ligada à solicitação do cookie; logado: ligada ao usuário (PRD §5.2, §3.6). */
export async function savePushSubscriptionAction(input: z.infer<typeof pushSubscriptionSchema>): Promise<ActionResult> {
  const parsed = pushSubscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Inscrição inválida." };
  const { endpoint, keys, consentCodeInNotification, userAgent } = parsed.data;
  const user = await getSessionUser();
  const accessRequestId = user ? null : unsign((await cookies()).get(PRELOGIN_COOKIE)?.value);
  // Sem dono identificável: aceita sem vincular, para não revelar se o e-mail já tinha solicitação.
  if (!user && !accessRequestId) return { ok: true };

  const owner = user ? { userId: user.id, accessRequestId: null } : { userId: null, accessRequestId };
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    // Re-inscrição do mesmo endpoint troca o dono: nunca fica ligada a dois usuários.
    create: { endpoint, p256dh: keys.p256dh, auth: keys.auth, consentCodeInNotification, userAgent, ...owner },
    update: { p256dh: keys.p256dh, auth: keys.auth, consentCodeInNotification, userAgent, revokedAt: null, ...owner },
  });
  if (user) revalidatePath("/app/perfil");
  return { ok: true };
}

export async function redeemCodeAction(input: z.infer<typeof redeemSchema>): Promise<ActionResult> {
  const user = await requireAuthenticatedUser();
  const parsed = redeemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const result = await redeemAccessCode(user, parsed.data.code);
  if (!result.ok) return result;
  redirect("/app/configurar");
}

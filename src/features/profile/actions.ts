"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAccess } from "@/server/authorization/guards";
import { prisma } from "@/server/db";

export async function removeDeviceAction(id: string) {
  const user = await requireActiveAccess();
  // Filtra pelo dono: não dá para revogar dispositivo de outra pessoa trocando o id.
  await prisma.pushSubscription.updateMany({ where: { id: z.string().cuid().parse(id), userId: user.id }, data: { revokedAt: new Date() } });
  revalidatePath("/app/perfil");
}

export async function updateNameAction(name: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireActiveAccess();
  const parsed = z.string().trim().min(1, "Informe um nome.").max(80).safeParse(name);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  await prisma.user.update({ where: { id: user.id }, data: { name: parsed.data } });
  revalidatePath("/app");
  return { ok: true };
}

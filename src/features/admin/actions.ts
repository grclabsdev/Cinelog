"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { audit } from "@/server/services/security";
import { approveAccessRequest, rejectAccessRequest, revokeAccess } from "@/server/services/access";

const idSchema = z.string().cuid();

export type ApproveResult = { ok: true; code: string; expiresAt: string; email: string } | { ok: false; error: string };

export async function approveAction(input: { requestId: string; email: boolean; push: boolean }): Promise<ApproveResult> {
  const admin = await requireAdmin();
  const parsed = z.object({ requestId: idSchema, email: z.boolean(), push: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  try {
    const r = await approveAccessRequest(parsed.data.requestId, admin.id, { email: parsed.data.email, push: parsed.data.push });
    revalidatePath("/admin/solicitacoes");
    // Código retornado somente nesta resposta, para envio manual (PRD §6.2).
    return { ok: true, code: r.code, expiresAt: r.expiresAt.toISOString(), email: r.email };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Falha ao aprovar." };
  }
}

export async function rejectAction(requestId: string) {
  const admin = await requireAdmin();
  await rejectAccessRequest(idSchema.parse(requestId), admin.id);
  revalidatePath("/admin/solicitacoes");
}

export async function revokeAction(requestId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  try {
    await revokeAccess(idSchema.parse(requestId), admin.id);
    revalidatePath("/admin/solicitacoes");
    revalidatePath("/admin/usuarios");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Falha ao revogar." };
  }
}

/** Suspender esconde o grupo de todos os membros (nenhuma leitura ou mutação passa); reativar devolve. */
export async function setGroupStatusAction(groupId: string, status: "ACTIVE" | "SUSPENDED") {
  const admin = await requireAdmin();
  const id = idSchema.parse(groupId);
  const s = z.enum(["ACTIVE", "SUSPENDED"]).parse(status);
  const r = await prisma.clubGroup.updateMany({ where: { id, status: { not: "ARCHIVED" } }, data: { status: s } });
  await audit({ actorId: admin.id, action: s === "SUSPENDED" ? "group.suspend" : "group.reactivate", entity: "ClubGroup", entityId: id, result: r.count ? "SUCCESS" : "FAILED" });
  revalidatePath("/admin/grupos");
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { UserError } from "@/lib/errors";
import { requireActiveAccess } from "@/server/authorization/guards";
import { createShareLink, revokeShareLink } from "@/server/services/share";

const schema = z.object({
  resourceType: z.enum(["MOVIE", "TV", "TOP_LIFETIME", "TOP_YEARLY"]),
  resourceId: z.string().min(1).max(40),
  includeRating: z.boolean(),
  includeReview: z.boolean(),
  expiresInDays: z.union([z.literal(7), z.literal(30), z.null()]),
});

export async function createShareAction(input: z.input<typeof schema>): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  const user = await requireActiveAccess();
  const d = schema.safeParse(input);
  if (!d.success) return { ok: false, error: "Dados inválidos." };
  try {
    const token = await createShareLink(user.id, d.data);
    revalidatePath("/app/perfil");
    return { ok: true, path: `/compartilhar/${token}` };
  } catch (e) {
    return { ok: false, error: e instanceof UserError ? e.message : "Não foi possível criar o link." };
  }
}

export async function revokeShareAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireActiveAccess();
  if (!z.string().cuid().safeParse(id).success) return { ok: false, error: "Link inválido." };
  await revokeShareLink(user.id, id); // filtra por dono
  revalidatePath("/app/perfil");
  return { ok: true };
}

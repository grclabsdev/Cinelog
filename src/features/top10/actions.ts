"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { UserError } from "@/lib/errors";
import { requireActiveAccess } from "@/server/authorization/guards";
import { saveLifetimeTop } from "@/server/services/top10";

export async function saveLifetimeAction(mediaIds: string[]): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireActiveAccess();
  const ids = z.array(z.string().cuid()).max(10).safeParse(mediaIds);
  if (!ids.success) return { ok: false, error: "Lista inválida." };
  try {
    await saveLifetimeTop(user.id, ids.data);
  } catch (e) {
    return { ok: false, error: e instanceof UserError ? e.message : "Não foi possível salvar. Tente de novo." };
  }
  revalidatePath("/app/top-10");
  return { ok: true };
}

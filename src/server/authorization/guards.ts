import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth/auth";
import { normalizeEmail } from "@/lib/domain/access-code";
import { accessDenial } from "@/lib/domain/access-denial";
import { prisma } from "@/server/db";

export type CurrentUser = { id: string; email: string; name: string; image: string | null; role: string };

/** Sessão Better Auth da requisição atual (deduplicada por render). */
export const getSessionUser = cache(async (): Promise<CurrentUser | null> => {
  const h = await headers(); // antes de auth(): no prerender isto marca o trecho como dinâmico, sem exigir env
  const session = await auth().api.getSession({ headers: h });
  if (!session) return null;
  const u = session.user as typeof session.user & { role?: string };
  return { id: u.id, email: u.email, name: u.name, image: u.image ?? null, role: u.role ?? "USER" };
});

export async function requireAuthenticatedUser(): Promise<CurrentUser> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar");
  return user;
}

/** Autorização CineLog sobre a sessão: exige grant ACTIVATED (ou ADMIN). Use em toda leitura e mutação privada. */
export const requireActiveAccess = cache(async (): Promise<CurrentUser> => {
  const user = await requireAuthenticatedUser();
  if (user.role === "ADMIN") return user;
  const req = await prisma.accessRequest.findUnique({
    where: { emailNormalized: normalizeEmail(user.email) },
    select: { status: true },
  });
  if (req?.status === "ACTIVATED") return user;
  // Código vencido com sessão ainda válida: a tela de ativação explica que é preciso pedir outro.
  if (req?.status === "APPROVED" || req?.status === "EXPIRED") redirect("/ativar");
  redirect(`/acesso?error=${accessDenial(req?.status)}`);
});

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireAuthenticatedUser();
  if (user.role !== "ADMIN") notFound(); // não revela a existência do painel
  return user;
}

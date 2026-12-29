import "server-only";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { z } from "zod";
import { isLocalDatabase } from "@/lib/env/local-database";
import { prisma } from "@/server/db";

export const DEV_USERS = [
  { id: "admin", name: "Admin de Teste", role: "ADMIN" },
  { id: "ana", name: "Ana de Teste", role: "USER" },
  { id: "beto", name: "Beto de Teste", role: "USER" },
] as const;

/** Entra sem Google só com `next dev` + banco local: nunca existe no build, nem diante de dados reais. */
export const devLoginEnabled = () => process.env.NODE_ENV === "development" && isLocalDatabase(process.env.DATABASE_URL);

/** Cria a conta de teste no primeiro uso e abre uma sessão comum: os hooks e guards de acesso continuam valendo. */
export const devLogin = () => ({
  id: "dev-login" as const,
  endpoints: {
    devSignIn: createAuthEndpoint(
      "/dev/sign-in",
      { method: "POST", body: z.object({ user: z.enum(DEV_USERS.map((u) => u.id)) }) },
      async (ctx) => {
        if (!devLoginEnabled()) throw new APIError("NOT_FOUND");
        const { id, name, role } = DEV_USERS.find((u) => u.id === ctx.body.user)!;
        const email = `${id}@cinelog.test`;
        // update vazio: se o admin revogar a conta de teste, ela continua revogada.
        await prisma.accessRequest.upsert({
          where: { emailNormalized: email },
          create: { emailNormalized: email, emailOriginal: email, status: "ACTIVATED", activatedAt: new Date() },
          update: {},
        });
        const user = await prisma.user.upsert({
          where: { email },
          create: { id: crypto.randomUUID(), email, name, role, emailVerified: true },
          update: {},
        });
        const session = await ctx.context.internalAdapter.createSession(user.id);
        await setSessionCookie(ctx, { session, user });
        return ctx.json({ ok: true });
      },
    ),
  },
});

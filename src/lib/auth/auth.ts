import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { normalizeEmail } from "@/lib/domain/access-code";
import { accessDenial } from "@/lib/domain/access-denial";
import { adminBootstrapEmails, env } from "@/lib/env/server";
import { prisma } from "@/server/db";
import { devLogin, devLoginEnabled } from "./dev-login";

/** O callback do Google só leva para `errorURL` os erros com `code`; sem ele, o navegador mostra o JSON cru. */
const denied = (code: string) => new APIError("FORBIDDEN", { code, message: code });

/** Login Google ≠ autorização: só e-mails aprovados (ou admins de bootstrap) chegam a ter conta/sessão (PRD §3.3, BR-002). */
async function assertMayHaveSession(email: string, role: string | undefined) {
  if (role === "ADMIN") return;
  const req = await prisma.accessRequest.findUnique({
    where: { emailNormalized: normalizeEmail(email) },
    select: { status: true },
  });
  if (req?.status !== "APPROVED" && req?.status !== "ACTIVATED") {
    throw denied(accessDenial(req?.status));
  }
}

function createAuth() {
  const e = env();
  return betterAuth({
    appName: "CineLog",
    baseURL: e.BETTER_AUTH_URL,
    secret: e.BETTER_AUTH_SECRET,
    onAPIError: { errorURL: new URL("/acesso", e.BETTER_AUTH_URL).href },
    database: prismaAdapter(prisma, { provider: "postgresql" }),
    emailAndPassword: { enabled: false }, // BR-001: somente Google
    socialProviders: {
      google: { clientId: e.GOOGLE_CLIENT_ID, clientSecret: e.GOOGLE_CLIENT_SECRET, prompt: "select_account" },
    },
    plugins: devLoginEnabled() ? [devLogin()] : [],
    user: {
      additionalFields: {
        // BR-029: papel nunca vem do cliente.
        role: { type: "string", required: false, defaultValue: "USER", input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!user.emailVerified) throw denied("email_not_verified");
            const role = adminBootstrapEmails().has(normalizeEmail(user.email)) ? "ADMIN" : "USER";
            await assertMayHaveSession(user.email, role);
            return { data: { ...user, role } };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { email: true, role: true } });
            if (!user) return false;
            await assertMayHaveSession(user.email, user.role);
          },
          after: async (session) => {
            await prisma.user.update({ where: { id: session.userId }, data: { lastSeenAt: new Date() } });
          },
        },
      },
    },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;
/** Lazy so `next build` doesn't need auth secrets. */
export function auth() {
  instance ??= createAuth();
  return instance;
}

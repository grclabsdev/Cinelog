import "server-only";
import { z } from "zod";

const optional = z.string().trim().min(1).optional().catch(undefined);

const schema = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "deve ter ao menos 32 caracteres"),
  BETTER_AUTH_URL: z.url(),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  ADMIN_BOOTSTRAP_EMAILS: z.string().default(""),
  DATABASE_URL: z.string().min(1),
  ACCESS_CODE_PEPPER: z.string().min(32, "deve ter ao menos 32 caracteres"),
  TMDB_API_READ_ACCESS_TOKEN: z.string().min(1),
  TMDB_LANGUAGE: z.string().default("pt-BR"),
  TMDB_REGION: z.string().length(2).default("BR"),
  // Optional integrations: when missing, the channel reports NOT_AVAILABLE instead of failing.
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default("CineLog <no-reply@example.com>"),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: optional,
  VAPID_PRIVATE_KEY: optional,
  VAPID_SUBJECT: z.string().default("mailto:admin@example.com"),
  CRON_SECRET: optional,
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

/** Validated server env. Throws a clear error that names missing vars without printing any value. */
export function env(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Configuração inválida do CineLog. Verifique o .env (${problems}).`);
  }
  cached = parsed.data;
  return cached;
}

export function adminBootstrapEmails(): Set<string> {
  return new Set(
    env()
      .ADMIN_BOOTSTRAP_EMAILS.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

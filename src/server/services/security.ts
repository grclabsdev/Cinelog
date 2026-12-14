import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import type { Prisma } from "@/generated/prisma/client";
import { env } from "@/lib/env/server";
import { prisma } from "@/server/db";

/** Hash do IP: limita tentativas sem guardar o IP em claro. */
export async function clientKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${env().ACCESS_CODE_PEPPER}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Janela fixa persistida no Postgres (funciona entre instâncias serverless — PRD §19.10).
 * Retorna `true` se a tentativa está dentro do limite.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitAttempt" ("key", "windowStart", "count") VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT ("key", "windowStart") DO UPDATE SET "count" = "RateLimitAttempt"."count" + 1
    RETURNING "count"`;
  return Number(rows[0]?.count ?? Infinity) <= limit;
}

export async function audit(entry: {
  actorId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  result: "SUCCESS" | "BLOCKED" | "FAILED";
  metadata?: Prisma.InputJsonValue; // nunca códigos, tokens ou comentários (PRD §22.7)
}) {
  await prisma.adminAuditLog.create({ data: { ...entry, entityId: entry.entityId ?? null } });
}

/** Assinatura HMAC para valores em cookie (ex.: vínculo da inscrição push pré-login). */
export function sign(value: string) {
  return `${value}.${createHmac("sha256", env().BETTER_AUTH_SECRET).update(value).digest("hex")}`;
}

export function unsign(signed: string | undefined): string | null {
  if (!signed) return null;
  const i = signed.lastIndexOf(".");
  if (i < 0) return null;
  const value = signed.slice(0, i);
  const a = Buffer.from(sign(value).slice(i + 1), "hex");
  const b = Buffer.from(signed.slice(i + 1), "hex");
  return a.length === b.length && timingSafeEqual(a, b) ? value : null;
}

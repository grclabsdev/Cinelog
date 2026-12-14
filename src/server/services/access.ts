import "server-only";
import type { DeliveryChannel, NotificationCategory } from "@/generated/prisma/client";
import { AccessApprovedEmail, accessApprovedText } from "@/emails/access-approved";
import {
  CODE_TTL_MS,
  generateAccessCode,
  hashAccessCode,
  isWellFormedCode,
  normalizeCode,
  normalizeEmail,
  safeEqualHex,
} from "@/lib/domain/access-code";
import { env } from "@/lib/env/server";
import { prisma } from "@/server/db";
import { type DeliveryResult, sendEmail, sendPushTo } from "@/server/integrations/notify";
import { audit, clientKey, rateLimit } from "./security";

const ACTIVE_CODE = { consumedAt: null, invalidatedAt: null } as const;

/** PRD §5.1. Retorna o id apenas quando ESTA chamada abriu a solicitação (para vincular push pré-login). */
export async function createAccessRequest(emailRaw: string): Promise<{ ok: true; requestId: string | null } | { ok: false; error: string }> {
  const ip = await clientKey();
  if (!(await rateLimit(`access-request:ip:${ip}`, 5, 60 * 60 * 1000))) {
    return { ok: false, error: "Muitas solicitações. Tente novamente mais tarde." };
  }
  const emailNormalized = normalizeEmail(emailRaw);
  const existing = await prisma.accessRequest.findUnique({ where: { emailNormalized } });

  // Já pendente/aprovado/ativo: resposta idêntica, sem revelar estado da conta (PRD §5.1).
  if (existing && ["PENDING", "APPROVED", "ACTIVATED"].includes(existing.status)) return { ok: true, requestId: null };

  const request = existing
    ? await prisma.accessRequest.update({
        where: { id: existing.id, status: existing.status }, // só reabre se o estado não mudou no meio
        data: { status: "PENDING", requestedAt: new Date(), emailOriginal: emailRaw.trim() },
      })
    : await prisma.accessRequest.create({ data: { emailNormalized, emailOriginal: emailRaw.trim() } });
  return { ok: true, requestId: request.id };
}

async function recordDelivery(
  accessRequestId: string,
  channel: DeliveryChannel,
  idempotencyKey: string,
  r: DeliveryResult,
  category: NotificationCategory = "ACCESS",
) {
  await prisma.notificationDelivery.upsert({
    where: { idempotencyKey },
    create: {
      accessRequestId, channel, category, idempotencyKey, status: r.status,
      providerMessageId: r.providerMessageId, errorCode: r.errorCode,
      sentAt: r.status === "SENT" ? new Date() : null,
    },
    update: { status: r.status, providerMessageId: r.providerMessageId, errorCode: r.errorCode },
  });
}

/**
 * Aprova (ou reemite/reativa): invalida o código anterior, gera um novo com validade de 168h e entrega
 * pelos canais escolhidos. O código em claro é retornado UMA vez para envio manual (PRD §5.4–5.5, §6.2).
 */
export async function approveAccessRequest(
  requestId: string,
  adminId: string,
  channels: { email: boolean; push: boolean },
): Promise<{ code: string; expiresAt: Date; email: string }> {
  const code = generateAccessCode();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + CODE_TTL_MS);

  const { request, codeId } = await prisma.$transaction(async (tx) => {
    const request = await tx.accessRequest.findUniqueOrThrow({ where: { id: requestId } });
    if (request.status === "ACTIVATED") throw new Error("Acesso já está ativo.");
    await tx.accessCode.updateMany({ where: { accessRequestId: requestId, ...ACTIVE_CODE }, data: { invalidatedAt: now } });
    const created = await tx.accessCode.create({
      data: {
        accessRequestId: requestId,
        codeHash: hashAccessCode(code, request.emailNormalized, env().ACCESS_CODE_PEPPER),
        expiresAt,
        createdByAdminId: adminId,
      },
    });
    await tx.accessRequest.update({
      where: { id: requestId },
      data: { status: "APPROVED", approvedAt: now, rejectedAt: null, revokedAt: null },
    });
    return { request, codeId: created.id };
  });

  await audit({
    actorId: adminId,
    action: request.status === "PENDING" ? "access.approve" : "access.code_reissue",
    entity: "AccessRequest",
    entityId: requestId,
    result: "SUCCESS",
    metadata: { previousStatus: request.status, channels },
  });

  const expiresLabel = expiresAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const appUrl = env().NEXT_PUBLIC_APP_URL;

  // Falha de push não invalida a aprovação nem consome o código (PRD §5.5).
  if (channels.push) {
    const subs = await prisma.pushSubscription.findMany({ where: { accessRequestId: requestId, revokedAt: null } });
    const withCode = subs.filter((s) => s.consentCodeInNotification);
    const generic = subs.filter((s) => !s.consentCodeInNotification);
    const results = await Promise.all([
      sendPushTo(withCode, { title: "Acesso ao CineLog aprovado", body: `Seu código: ${code}`, url: "/entrar", tag: "access" }),
      sendPushTo(generic, { title: "Acesso ao CineLog aprovado", body: "Confira seu e-mail para o código de ativação.", url: "/entrar", tag: "access" }),
    ]);
    const r = results.find((x) => x.status === "SENT") ?? results.find((x) => x.status === "FAILED") ?? results[0];
    await recordDelivery(requestId, "PUSH", `push:access:${codeId}`, r);
  } else {
    await recordDelivery(requestId, "PUSH", `push:access:${codeId}`, { status: "NOT_AVAILABLE", errorCode: "not_selected" });
  }

  if (channels.email) {
    const props = { code, expiresAt: expiresLabel, appUrl };
    const r = await sendEmail({
      to: request.emailNormalized,
      subject: "Seu acesso ao CineLog foi aprovado",
      react: AccessApprovedEmail(props),
      text: accessApprovedText(props),
      idempotencyKey: `access-code/${codeId}`,
    });
    await recordDelivery(requestId, "EMAIL", `email:access:${codeId}`, r);
  } else {
    await recordDelivery(requestId, "EMAIL", `email:access:${codeId}`, { status: "NOT_AVAILABLE", errorCode: "not_selected" });
  }

  return { code, expiresAt, email: request.emailNormalized };
}

export async function rejectAccessRequest(requestId: string, adminId: string) {
  const now = new Date();
  await prisma.$transaction([
    prisma.accessCode.updateMany({ where: { accessRequestId: requestId, ...ACTIVE_CODE }, data: { invalidatedAt: now } }),
    prisma.accessRequest.update({ where: { id: requestId, status: { in: ["PENDING", "APPROVED", "EXPIRED"] } }, data: { status: "REJECTED", rejectedAt: now } }),
  ]);
  await audit({ actorId: adminId, action: "access.reject", entity: "AccessRequest", entityId: requestId, result: "SUCCESS" });
}

/** Revoga: nega novas requisições e derruba todas as sessões do usuário (PRD §5.7). */
export async function revokeAccess(requestId: string, adminId: string) {
  const now = new Date();
  const request = await prisma.accessRequest.findUniqueOrThrow({ where: { id: requestId } });
  const user = await prisma.user.findUnique({ where: { email: request.emailNormalized }, select: { id: true, role: true } });
  if (user?.role === "ADMIN") throw new Error("Não é possível revogar um administrador por aqui.");
  await prisma.$transaction([
    prisma.accessCode.updateMany({ where: { accessRequestId: requestId, ...ACTIVE_CODE }, data: { invalidatedAt: now } }),
    prisma.accessRequest.update({ where: { id: requestId }, data: { status: "REVOKED", revokedAt: now } }),
    ...(user ? [prisma.session.deleteMany({ where: { userId: user.id } })] : []),
  ]);
  await audit({ actorId: adminId, action: "access.revoke", entity: "AccessRequest", entityId: requestId, result: "SUCCESS", metadata: { sessionsInvalidated: !!user } });
}

/** Atualiza para EXPIRED as aprovações cujo código vigente venceu (apresentação; o resgate valida sozinho). */
export async function markExpiredRequests() {
  const expired = await prisma.accessCode.findMany({
    where: { ...ACTIVE_CODE, expiresAt: { lt: new Date() }, accessRequest: { status: "APPROVED" } },
    select: { accessRequestId: true },
  });
  if (expired.length === 0) return;
  await prisma.accessRequest.updateMany({
    where: { id: { in: expired.map((e) => e.accessRequestId) }, status: "APPROVED" },
    data: { status: "EXPIRED" },
  });
}

const GENERIC_FAIL = "Código inválido ou expirado. Confira e tente novamente, ou peça um novo código ao administrador.";

/**
 * Resgate atômico do código (PRD §5.6): o UPDATE condicional garante que duas requisições simultâneas
 * não consumam o mesmo código. Mensagens genéricas não revelam qual parte falhou.
 */
export async function redeemAccessCode(user: { id: string; email: string }, codeInput: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const emailNormalized = normalizeEmail(user.email);
  const ip = await clientKey();
  const allowed =
    (await rateLimit(`redeem:ip:${ip}`, 10, 15 * 60 * 1000)) &&
    (await rateLimit(`redeem:email:${emailNormalized}`, 5, 15 * 60 * 1000));
  if (!allowed) {
    await audit({ actorId: user.id, action: "access.redeem", entity: "User", entityId: user.id, result: "BLOCKED", metadata: { reason: "rate_limited" } });
    return { ok: false, error: "Muitas tentativas. Aguarde 15 minutos e tente novamente." };
  }

  const code = normalizeCode(codeInput);
  const request = await prisma.accessRequest.findUnique({
    where: { emailNormalized },
    include: { codes: { where: ACTIVE_CODE, take: 1 } },
  });
  const active = request?.codes[0];
  const fail = async (reason: string) => {
    await audit({ actorId: user.id, action: "access.redeem", entity: "AccessRequest", entityId: request?.id, result: "BLOCKED", metadata: { reason } });
    return { ok: false as const, error: GENERIC_FAIL };
  };

  if (!request || request.status !== "APPROVED" || !active) return fail("no_active_code");
  if (!isWellFormedCode(code)) return fail("malformed");
  if (!safeEqualHex(active.codeHash, hashAccessCode(code, emailNormalized, env().ACCESS_CODE_PEPPER))) return fail("mismatch");
  const now = new Date();
  if (active.expiresAt <= now) {
    await prisma.accessRequest.update({ where: { id: request.id }, data: { status: "EXPIRED" } });
    return fail("expired");
  }

  const consumed = await prisma.$transaction(async (tx) => {
    const { count } = await tx.accessCode.updateMany({
      where: { id: active.id, ...ACTIVE_CODE, expiresAt: { gt: now } },
      data: { consumedAt: now },
    });
    if (count !== 1) return false;
    await tx.accessRequest.update({
      where: { id: request.id },
      data: { status: "ACTIVATED", activatedAt: now, firstLoginAt: request.firstLoginAt ?? now },
    });
    // Inscrições push feitas antes do login passam a ser do usuário (nunca de dois usuários).
    await tx.pushSubscription.updateMany({ where: { accessRequestId: request.id, revokedAt: null }, data: { userId: user.id } });
    await tx.userPreference.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
    return true;
  });
  if (!consumed) return fail("race_lost");

  await audit({ actorId: user.id, action: "access.redeem", entity: "AccessRequest", entityId: request.id, result: "SUCCESS" });
  return { ok: true };
}

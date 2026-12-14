import "server-only";
import { Resend } from "resend";
import { sendNotification, setVapidDetails } from "web-push";
import type { DeliveryStatus } from "@/generated/prisma/client";
import { env } from "@/lib/env/server";
import { prisma } from "@/server/db";

export type DeliveryResult = { status: DeliveryStatus; providerMessageId?: string; errorCode?: string };

/** Envia e-mail via Resend com idempotência. Sem RESEND_API_KEY → NOT_AVAILABLE (modo dev identificado). */
export async function sendEmail(input: {
  to: string;
  subject: string;
  react: React.ReactElement;
  text: string;
  idempotencyKey: string;
}): Promise<DeliveryResult> {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  if (!RESEND_API_KEY) {
    console.warn("[email] RESEND_API_KEY ausente — envio ignorado (modo desenvolvimento).");
    return { status: "NOT_AVAILABLE", errorCode: "not_configured" };
  }
  try {
    const { data, error } = await new Resend(RESEND_API_KEY).emails.send(
      { from: EMAIL_FROM, to: input.to, subject: input.subject, react: input.react, text: input.text },
      { idempotencyKey: input.idempotencyKey },
    );
    if (error) return { status: "FAILED", errorCode: error.name };
    return { status: "SENT", providerMessageId: data?.id };
  } catch {
    return { status: "FAILED", errorCode: "exception" };
  }
}

let vapidReady = false;
function pushConfigured() {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT } = env();
  if (!pub || !priv) return false;
  if (!vapidReady) {
    setVapidDetails(VAPID_SUBJECT, pub, priv);
    vapidReady = true;
  }
  return true;
}

export type PushPayload = { title: string; body: string; url: string; tag?: string };

/**
 * Envia push para inscrições ativas. 404/410 revogam a inscrição (PRD §3.6).
 * O payload pode conter o código de acesso: nunca é logado nem persistido.
 */
export async function sendPushTo(
  subscriptions: { id: string; endpoint: string; p256dh: string; auth: string }[],
  payload: PushPayload,
): Promise<DeliveryResult> {
  if (!pushConfigured()) return { status: "NOT_AVAILABLE", errorCode: "not_configured" };
  if (subscriptions.length === 0) return { status: "NOT_AVAILABLE", errorCode: "no_subscription" };
  let sent = 0;
  let lastError: string | undefined;
  for (const s of subscriptions) {
    try {
      await sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload),
        { TTL: 60 * 60 * 24, urgency: "high" },
      );
      sent++;
      await prisma.pushSubscription.update({ where: { id: s.id }, data: { lastUsedAt: new Date() } });
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode;
      lastError = code ? `http_${code}` : "exception";
      if (code === 404 || code === 410) {
        await prisma.pushSubscription.update({ where: { id: s.id }, data: { revokedAt: new Date() } });
      }
    }
  }
  return sent > 0 ? { status: "SENT" } : { status: "FAILED", errorCode: lastError };
}

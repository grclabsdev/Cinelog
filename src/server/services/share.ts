import "server-only";
import { UserError } from "@/lib/errors";
import { cache } from "react";
import type { ShareResourceType } from "@/generated/prisma/client";
import { normalizeEmail } from "@/lib/domain/access-code";
import { authorizedPersonal, hashShareToken, isShareActive, newShareToken } from "@/lib/domain/top10";
import { prisma } from "@/server/db";
import { seriesSummary } from "@/server/services/library";
import { rateLimit } from "@/server/services/security";
import { getLifetimeTop, getYearTop } from "@/server/services/top10";

export type ShareInput = {
  resourceType: Exclude<ShareResourceType, "EPISODE">;
  resourceId: string;
  includeRating: boolean;
  includeReview: boolean;
  expiresInDays: number | null;
};

/** Cria o link e devolve o token uma única vez; o banco guarda só o hash (PRD §14.4). */
export async function createShareLink(userId: string, input: ShareInput): Promise<string> {
  if (!(await rateLimit(`share:${userId}`, 30, 3600_000))) throw new UserError("Muitos links em pouco tempo. Tente mais tarde.");
  let { resourceId, includeReview } = input;
  switch (input.resourceType) {
    case "MOVIE":
    case "TV": {
      const entry = await prisma.userMedia.findFirst({
        where: { userId, mediaId: resourceId, media: { mediaType: input.resourceType } },
        select: { id: true },
      });
      if (!entry) throw new UserError("Título fora da sua biblioteca.");
      if (input.resourceType === "TV") includeReview = false; // série não tem comentário próprio
      break;
    }
    case "TOP_LIFETIME": {
      const top = await getLifetimeTop(userId);
      if (!top.id || top.items.length === 0) throw new UserError("Seu Top 10 da vida está vazio.");
      resourceId = top.id;
      includeReview = false;
      break;
    }
    case "TOP_YEARLY":
      if (!/^\d{4}$/.test(resourceId)) throw new UserError("Ano inválido.");
      includeReview = false;
      break;
  }
  const token = newShareToken();
  await prisma.shareLink.create({
    data: {
      tokenHash: hashShareToken(token),
      ownerUserId: userId,
      resourceType: input.resourceType,
      resourceId,
      includeRating: input.includeRating,
      includeReview,
      expiresAt: input.expiresInDays ? new Date(Date.now() + input.expiresInDays * 86_400_000) : null,
    },
  });
  return token;
}

export async function revokeShareLink(userId: string, id: string) {
  await prisma.shareLink.updateMany({ where: { id, ownerUserId: userId, revokedAt: null }, data: { revokedAt: new Date() } });
}

/** Links ativos do usuário, com um rótulo legível. */
export async function listShareLinks(userId: string) {
  const now = new Date();
  const links = await prisma.shareLink.findMany({
    where: { ownerUserId: userId, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    orderBy: { createdAt: "desc" },
  });
  const mediaIds = links.filter((l) => l.resourceType === "MOVIE" || l.resourceType === "TV").map((l) => l.resourceId);
  const titles = new Map((await prisma.media.findMany({ where: { id: { in: mediaIds } }, select: { id: true, title: true } })).map((m) => [m.id, m.title]));
  return links.map((l) => ({
    id: l.id,
    label:
      l.resourceType === "TOP_LIFETIME" ? "Top 10 da vida" : l.resourceType === "TOP_YEARLY" ? `Top 10 de ${l.resourceId}` : (titles.get(l.resourceId) ?? "Título"),
    includeRating: l.includeRating,
    includeReview: l.includeReview,
    expiresAt: l.expiresAt,
    createdAt: l.createdAt,
  }));
}

export async function personalRating(userId: string, media: { id: string; mediaType: "MOVIE" | "TV" }) {
  if (media.mediaType === "TV") {
    const s = await seriesSummary(userId, media.id);
    return { ratingHalfSteps: s.average === null ? null : s.average * 2, review: null };
  }
  const e = await prisma.userMedia.findUnique({ where: { userId_mediaId: { userId, mediaId: media.id } }, select: { ratingHalfSteps: true, review: true, status: true } });
  return e?.status === "WATCHED" ? { ratingHalfSteps: e.ratingHalfSteps, review: e.review } : null;
}

/**
 * Resolve o link no momento da consulta (sem snapshot), só com campos autorizados.
 * Devolve null para link inexistente, revogado, expirado ou de conta sem acesso.
 */
export const resolveShare = cache(async (token: string) => {
  if (token.length > 100) return null;
  const link = await prisma.shareLink.findUnique({ where: { tokenHash: hashShareToken(token) }, include: { owner: { select: { id: true, email: true, role: true } } } });
  if (!link || !isShareActive(link)) return null;
  if (link.owner.role !== "ADMIN") {
    const access = await prisma.accessRequest.findUnique({ where: { emailNormalized: normalizeEmail(link.owner.email) }, select: { status: true } });
    if (access?.status !== "ACTIVATED") return null;
  }
  const ownerId = link.owner.id;

  if (link.resourceType === "MOVIE" || link.resourceType === "TV") {
    const media = await prisma.media.findUnique({ where: { id: link.resourceId } });
    if (!media) return null;
    return { kind: "title" as const, media, ...authorizedPersonal(link, link.includeRating || link.includeReview ? await personalRating(ownerId, media) : null) };
  }

  const items =
    link.resourceType === "TOP_LIFETIME"
      ? (await getLifetimeTop(ownerId)).items.map((media) => ({ media, ratingHalfSteps: null as number | null }))
      : (await getYearTop(ownerId, Number(link.resourceId))).map((e) => ({ media: e.media, ratingHalfSteps: e.average * 2 }));
  if (link.resourceType === "TOP_LIFETIME" && link.includeRating) {
    for (const i of items) i.ratingHalfSteps = (await personalRating(ownerId, i.media))?.ratingHalfSteps ?? null;
  }
  return {
    kind: "list" as const,
    title: link.resourceType === "TOP_LIFETIME" ? "Top 10 da vida" : `Top 10 de ${link.resourceId}`,
    items: items.map((i) => ({ media: i.media, ...authorizedPersonal({ includeRating: link.includeRating, includeReview: false }, { ratingHalfSteps: i.ratingHalfSteps, review: null }) })),
  };
});

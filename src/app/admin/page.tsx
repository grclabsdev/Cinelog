import { requireAdmin } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { markExpiredRequests } from "@/server/services/access";

export default async function AdminHome() {
  await requireAdmin();
  await markExpiredRequests();
  const [active, pending, awaiting, expired, firstLogin, groups] = await Promise.all([
    prisma.accessRequest.count({ where: { status: "ACTIVATED" } }),
    prisma.accessRequest.count({ where: { status: "PENDING" } }),
    prisma.accessRequest.count({ where: { status: "APPROVED" } }),
    prisma.accessRequest.count({ where: { status: "EXPIRED" } }),
    prisma.accessRequest.count({ where: { firstLoginAt: { not: null } } }),
    prisma.clubGroup.count(),
  ]);
  const cards = [
    ["Usuários ativos", active],
    ["Solicitações pendentes", pending],
    ["Aguardando primeiro login", awaiting],
    ["Códigos expirados", expired],
    ["Com primeiro login", firstLogin],
    ["Grupos", groups],
  ] as const;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Visão geral</h1>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-subtle bg-surface p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-heading text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

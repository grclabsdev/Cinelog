import type { Metadata } from "next";
import Link from "next/link";
import { FilterLinks } from "@/components/layout/filter-links";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AccessRequestStatus, Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { markExpiredRequests } from "@/server/services/access";
import { RequestActions } from "./request-actions";

export const metadata: Metadata = { title: "Solicitações" };

const PAGE_SIZE = 25;
const FILTERS: Record<string, { label: string; status?: AccessRequestStatus }> = {
  todos: { label: "Todos" },
  pendentes: { label: "Pendentes", status: "PENDING" },
  aprovados: { label: "Aprovados", status: "APPROVED" },
  ativos: { label: "Ativos", status: "ACTIVATED" },
  expirados: { label: "Expirados", status: "EXPIRED" },
  rejeitados: { label: "Rejeitados", status: "REJECTED" },
  revogados: { label: "Revogados", status: "REVOKED" },
};
const STATUS_LABEL: Record<AccessRequestStatus, string> = {
  PENDING: "Pendente", APPROVED: "Aprovado", ACTIVATED: "Ativo", EXPIRED: "Expirado", REJECTED: "Rejeitado", REVOKED: "Revogado",
};
const DELIVERY_LABEL: Record<string, string> = { PENDING: "Pendente", SENT: "Enviado", FAILED: "Falhou", NOT_AVAILABLE: "Indisponível" };

const fmt = (d: Date | null | undefined) => (d ? d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "—");

function remaining(expiresAt: Date | undefined) {
  if (!expiresAt) return "—";
  const ms = expiresAt.getTime() - Date.now();
  if (ms <= 0) return "Expirado";
  const h = Math.floor(ms / 3_600_000);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${Math.floor((ms % 3_600_000) / 60_000)}min`;
}

export default async function Solicitacoes({ searchParams }: PageProps<"/admin/solicitacoes">) {
  await requireAdmin();
  await markExpiredRequests();
  const sp = await searchParams;
  const key = typeof sp.filtro === "string" && sp.filtro in FILTERS ? sp.filtro : "todos";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase().slice(0, 254) : "";
  const order = sp.ordem === "antigos" ? "asc" : "desc";
  const page = Math.max(1, Number(sp.pagina) || 1);

  const where: Prisma.AccessRequestWhereInput = {
    ...(FILTERS[key].status ? { status: FILTERS[key].status } : {}),
    ...(q ? { emailNormalized: { contains: q } } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.accessRequest.count({ where }),
    prisma.accessRequest.findMany({
      where,
      orderBy: { requestedAt: order },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        codes: { where: { consumedAt: null, invalidatedAt: null }, select: { expiresAt: true }, take: 1 },
        deliveries: { orderBy: { createdAt: "desc" }, take: 4, select: { channel: true, status: true } },
        _count: { select: { pushSubscriptions: { where: { revokedAt: null } } } },
      },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (over: Record<string, string | number>) =>
    `/admin/solicitacoes?${new URLSearchParams({ filtro: key, q, ordem: order === "asc" ? "antigos" : "recentes", pagina: String(page), ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, String(v)])) })}`;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Solicitações de acesso</h1>
      <form className="flex flex-wrap gap-2">
        <input type="hidden" name="filtro" value={key} />
        <label htmlFor="q" className="sr-only">Pesquisar por e-mail</label>
        <input id="q" name="q" defaultValue={q} placeholder="Pesquisar por e-mail…" className="h-10 min-w-60 flex-1 rounded-lg border border-input bg-input/30 px-4 text-sm" />
        <select name="ordem" defaultValue={order === "asc" ? "antigos" : "recentes"} aria-label="Ordenar por data" className="h-10 rounded-lg border border-input bg-input/30 px-2 text-sm">
          <option value="recentes">Mais recentes</option>
          <option value="antigos">Mais antigas</option>
        </select>
        <button className={buttonVariants({ variant: "outline" })}>Aplicar</button>
      </form>
      <FilterLinks label="Filtrar por status" current={key} options={Object.entries(FILTERS).map(([k, v]) => ({ value: k, label: v.label, href: qs({ filtro: k, pagina: 1 }) }))} />

      <div className="overflow-x-auto rounded-xl border border-subtle">
        <Table>
          <TableHeader>
            <TableRow>
              {["E-mail", "Status", "Solicitação", "Aprovação", "Validade", "Tempo restante", "Push", "E-mail", "Primeiro login", "Ações"].map((h, i) => (
                <TableHead key={i}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={10} className="py-10 text-center text-muted-foreground">Nenhuma solicitação neste filtro.</TableCell>
              </TableRow>
            )}
            {rows.map((r) => {
              const code = r.codes[0];
              const push = r.deliveries.find((d) => d.channel === "PUSH");
              const email = r.deliveries.find((d) => d.channel === "EMAIL");
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.emailNormalized}</TableCell>
                  <TableCell><Badge variant={r.status === "ACTIVATED" ? "secondary" : "outline"}>{STATUS_LABEL[r.status]}</Badge></TableCell>
                  <TableCell>{fmt(r.requestedAt)}</TableCell>
                  <TableCell>{fmt(r.approvedAt)}</TableCell>
                  <TableCell>{fmt(code?.expiresAt)}</TableCell>
                  <TableCell>{r.status === "EXPIRED" ? "Expirado" : remaining(code?.expiresAt)}</TableCell>
                  <TableCell>{push ? DELIVERY_LABEL[push.status] : "—"}</TableCell>
                  <TableCell>{email ? DELIVERY_LABEL[email.status] : "—"}</TableCell>
                  <TableCell>{fmt(r.firstLoginAt)}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <RequestActions id={r.id} email={r.emailNormalized} status={r.status} hasPush={r._count.pushSubscriptions > 0} />
                      <Link href={`/admin/auditoria?entidade=${r.id}`} className="text-xs text-watchlist hover:underline">Histórico</Link>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <nav aria-label="Paginação" className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{total} solicitações · página {page} de {pages}</span>
        <span className="flex gap-2">
          {page > 1 && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={qs({ pagina: page - 1 })}>Anterior</Link>}
          {page < pages && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={qs({ pagina: page + 1 })}>Próxima</Link>}
        </span>
      </nav>
    </div>
  );
}

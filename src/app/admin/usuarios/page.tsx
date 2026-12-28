import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/server/authorization/guards";
import { prisma } from "@/server/db";
import { RequestActions } from "../solicitacoes/request-actions";

export const metadata: Metadata = { title: "Usuários" };
const fmt = (d: Date | null | undefined) => (d ? d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "—");

export default async function Usuarios() {
  await requireAdmin();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 200, // shortcut: sem paginação; uso familiar não passa disso. Paginar quando necessário.
    include: { clubMemberships: { where: { leftAt: null }, include: { group: { select: { name: true } } } } },
  });
  const requests = await prisma.accessRequest.findMany({ where: { emailNormalized: { in: users.map((u) => u.email.toLowerCase()) } } });
  const byEmail = new Map(requests.map((r) => [r.emailNormalized, r]));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Usuários</h1>
      <div className="overflow-x-auto rounded-xl border border-subtle">
        <Table>
          <TableHeader>
            <TableRow>
              {["Nome", "E-mail", "Solicitação", "Aprovação", "Primeiro login", "Último acesso", "Autorização", "Papel", "Grupos", "Ações"].map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const r = byEmail.get(u.email.toLowerCase());
              return (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{fmt(r?.requestedAt)}</TableCell>
                  <TableCell>{fmt(r?.approvedAt)}</TableCell>
                  <TableCell>{fmt(r?.firstLoginAt)}</TableCell>
                  <TableCell>{fmt(u.lastSeenAt)}</TableCell>
                  <TableCell>{u.role === "ADMIN" ? "—" : (r?.status ?? "—")}</TableCell>
                  <TableCell><Badge variant={u.role === "ADMIN" ? "secondary" : "outline"}>{u.role}</Badge></TableCell>
                  <TableCell>{u.clubMemberships.map((m) => m.group.name).join(", ") || "—"}</TableCell>
                  <TableCell>{r && u.role !== "ADMIN" && <RequestActions id={r.id} email={r.emailNormalized} status={r.status} hasPush={false} />}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { GroupStatusButton } from "./group-status-button";
import { requireAdmin } from "@/server/authorization/guards";
import { prisma } from "@/server/db";

export const metadata: Metadata = { title: "Grupos" };

export default async function Grupos() {
  await requireAdmin();
  const groups = await prisma.clubGroup.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { members: { where: { leftAt: null } } } } },
  });
  const creators = await prisma.user.findMany({ where: { id: { in: groups.map((g) => g.createdByUserId) } }, select: { id: true, name: true } });
  const names = new Map(creators.map((c) => [c.id, c.name]));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Grupos</h1>
      <div className="overflow-x-auto rounded-xl border border-subtle">
        <Table>
          <TableHeader>
            <TableRow>{["Nome", "Criador", "Participantes", "Criado em", "Status", "Ações"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow>
          </TableHeader>
          <TableBody>
            {groups.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Nenhum grupo criado ainda.</TableCell></TableRow>
            )}
            {groups.map((g) => (
              <TableRow key={g.id}>
                <TableCell className="font-medium">{g.name}</TableCell>
                <TableCell>{names.get(g.createdByUserId) ?? "—"}</TableCell>
                <TableCell>{g._count.members}</TableCell>
                <TableCell>{g.createdAt.toLocaleDateString("pt-BR")}</TableCell>
                <TableCell>{{ ACTIVE: "Ativo", SUSPENDED: "Suspenso", ARCHIVED: "Arquivado" }[g.status]}</TableCell>
                <TableCell><GroupStatusButton id={g.id} name={g.name} status={g.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

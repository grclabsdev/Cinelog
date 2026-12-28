import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/server/authorization/guards";
import { prisma } from "@/server/db";

export const metadata: Metadata = { title: "Auditoria" };
const PAGE_SIZE = 50;

export default async function Auditoria({ searchParams }: PageProps<"/admin/auditoria">) {
  await requireAdmin();
  const sp = await searchParams;
  const entityId = typeof sp.entidade === "string" ? sp.entidade.slice(0, 64) : undefined;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const where = entityId ? { entityId } : {};
  const logs = await prisma.adminAuditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE + 1 });
  const hasMore = logs.length > PAGE_SIZE;
  const actors = await prisma.user.findMany({ where: { id: { in: logs.map((l) => l.actorId).filter((x): x is string => !!x) } }, select: { id: true, email: true } });
  const actorEmail = new Map(actors.map((a) => [a.id, a.email]));
  const href = (p: number) => `/admin/auditoria?${new URLSearchParams({ ...(entityId ? { entidade: entityId } : {}), pagina: String(p) })}`;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Auditoria</h1>
      {entityId && <p className="text-sm text-muted-foreground">Histórico de uma solicitação. <Link href="/admin/auditoria" className="text-watchlist hover:underline">Ver tudo</Link></p>}
      <div className="overflow-x-auto rounded-xl border border-subtle">
        <Table>
          <TableHeader>
            <TableRow>{["Quando", "Ator", "Ação", "Entidade", "Resultado", "Detalhes"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Sem registros.</TableCell></TableRow>}
            {logs.slice(0, PAGE_SIZE).map((l) => (
              <TableRow key={l.id}>
                <TableCell>{l.createdAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</TableCell>
                <TableCell>{l.actorId ? (actorEmail.get(l.actorId) ?? l.actorId) : "sistema"}</TableCell>
                <TableCell className="font-mono text-xs">{l.action}</TableCell>
                <TableCell className="text-xs">{l.entity} {l.entityId && <span className="text-muted-foreground">{l.entityId}</span>}</TableCell>
                <TableCell>{l.result}</TableCell>
                <TableCell className="max-w-64 truncate font-mono text-xs text-muted-foreground">{l.metadata ? JSON.stringify(l.metadata) : ""}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <nav aria-label="Paginação" className="flex justify-end gap-2">
        {page > 1 && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={href(page - 1)}>Anterior</Link>}
        {hasMore && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={href(page + 1)}>Próxima</Link>}
      </nav>
    </div>
  );
}

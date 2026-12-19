import { prisma } from "@/server/db";

/** Para monitor de uptime: 200 se o app responde e o banco aceita consulta; 503 caso contrário. Não expõe detalhes. */
export async function GET() {
  // then() encadeado: falha de configuração (env ausente) também vira 503, não 500.
  const ok = await Promise.resolve()
    .then(() => prisma.$queryRaw`SELECT 1`)
    .then(() => true, () => false);
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}

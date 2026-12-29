import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { isLocalDatabase } from "@/lib/env/local-database";
import { env } from "@/lib/env/server";

// One client per instance (kept across dev hot reloads). Created lazily so `next build`
// can import this module without database env vars.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function client(): PrismaClient {
  if (!globalForPrisma.prisma) {
    const connectionString = env().DATABASE_URL;
    // O driver do Neon fala por WebSocket, que um Postgres comum não atende.
    const adapter = isLocalDatabase(connectionString) ? new PrismaPg({ connectionString }) : new PrismaNeon({ connectionString });
    globalForPrisma.prisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.prisma;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const c = client();
    const value = Reflect.get(c, prop);
    return typeof value === "function" ? value.bind(c) : value;
  },
});

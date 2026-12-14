/**
 * Bootstrap seguro do administrador (PRD §2.3, BR-029): promove a ADMIN as contas cujo e-mail está em
 * ADMIN_BOOTSTRAP_EMAILS (variável de servidor). Nunca por formulário. Idempotente.
 * Rodar depois do primeiro login Google do admin: `pnpm db:seed`.
 */
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const emails = (process.env.ADMIN_BOOTSTRAP_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
if (emails.length === 0) {
  console.error("ADMIN_BOOTSTRAP_EMAILS vazio: nada a fazer.");
  process.exit(1);
}

async function main() {
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }) });
const { count } = await prisma.user.updateMany({ where: { email: { in: emails, mode: "insensitive" } }, data: { role: "ADMIN" } });
await prisma.adminAuditLog.create({
  data: { actorId: null, action: "role.bootstrap_admin", entity: "User", result: "SUCCESS", metadata: { promoted: count } },
});
console.log(`${count} conta(s) promovida(s) a ADMIN. (Contas criadas depois do seed já nascem ADMIN pelo hook de cadastro.)`);
await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

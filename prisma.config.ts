import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations usam a conexão direta (não pooled) do Neon — PRD §3.1.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});

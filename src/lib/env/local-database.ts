/** Banco do docker-compose nesta máquina. Decide o driver do Prisma e é uma das travas do login de teste. */
export function isLocalDatabase(url: string | undefined): boolean {
  return !!url && URL.canParse(url) && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
}

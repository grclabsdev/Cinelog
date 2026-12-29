/** Página-mãe para o botão Voltar quando não há histórico dentro do app. */
export function parentPath(path: string, home: string) {
  if (path.startsWith("/app/clube/")) return "/app/clube";
  if (path.startsWith("/admin/")) return "/admin";
  const series = path.match(/^(\/app\/titulo\/tv\/\d+)\/\d+\/\d+$/); // episódio sobe para a série
  if (series) return series[1];
  return home;
}

/** Curva de borracha: acompanha o dedo no começo e resiste cada vez mais, sem passar de `limit`. */
export function rubberBand(distance: number, limit: number) {
  return distance <= 0 ? 0 : (1 - 1 / ((distance * 0.55) / limit + 1)) * limit;
}

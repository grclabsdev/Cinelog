/** Página-mãe para o botão Voltar quando não há histórico dentro do app. */
export function parentPath(path: string, home: string) {
  if (path.startsWith("/app/clube/")) return "/app/clube";
  if (path.startsWith("/admin/")) return "/admin";
  return home;
}

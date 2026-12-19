import type { Instrumentation } from "next";

export function register() {}

/**
 * Log estruturado (uma linha JSON) de todo erro de servidor, lido pelos Logs da Vercel.
 * Sem query string, headers, corpo ou dados de usuário: só rota, tipo e o digest que aparece na tela de erro.
 */
export const onRequestError: Instrumentation.onRequestError = (err, request, context) => {
  const e = err as Error & { digest?: string };
  console.error(
    JSON.stringify({
      level: "error",
      at: new Date().toISOString(),
      digest: e.digest ?? null,
      error: e.name,
      method: request.method,
      route: context.routePath,
      routeType: context.routeType,
    }),
  );
};

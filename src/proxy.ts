import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Redirecionamento otimista: sem cookie de sessão, nem tenta renderizar a área privada.
 * NÃO é a autorização — cada página/ação valida sessão, acesso e papel no servidor (PRD §4.4).
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const to = new URL("/entrar", request.url);
    // Convite do Clube: volta para o convite depois do login.
    if (request.nextUrl.pathname.startsWith("/app/clube/convite/")) to.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(to);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*", "/admin/:path*", "/ativar"] };

import type { Metadata } from "next";
import Link from "next/link";
import { BackButton } from "@/components/layout/back-button";

export const metadata: Metadata = { title: { default: "Administração", template: "%s · Admin CineLog" } };

const LINKS = [
  ["/admin", "Visão geral"],
  ["/admin/solicitacoes", "Solicitações"],
  ["/admin/usuarios", "Usuários"],
  ["/admin/grupos", "Grupos"],
  ["/admin/auditoria", "Auditoria"],
] as const;

// Shell estático; cada página chama requireAdmin() no servidor.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-safe pt-[calc(1.5rem+var(--safe-top))] pb-[calc(1.5rem+var(--safe-bottom))]">
      <header className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-4 border-b border-subtle pb-4">
        <BackButton home="/app" />
        <Link href="/app" className="font-heading text-lg font-bold">
          Cine<span className="text-rating">Log</span> <span className="text-sm font-normal text-muted-foreground">admin</span>
        </Link>
        <nav aria-label="Administração" className="flex flex-wrap gap-4 text-sm">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="text-muted-foreground hover:text-foreground">{label}</Link>
          ))}
        </nav>
      </header>
      <main id="conteudo">{children}</main>
    </div>
  );
}

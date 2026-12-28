"use client";

import { Bookmark, Home, Library, ListVideo, Popcorn, Search, Sparkles, Trophy, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

// `tab`: entra na barra inferior do celular. Quatro abas; o resto entra pelo Início, pela Biblioteca e pelo avatar (Perfil).
const ITEMS = [
  { href: "/app", label: "Início", icon: Home, exact: true, tab: true },
  { href: "/app/buscar", label: "Buscar", icon: Search, tab: true },
  { href: "/app/proximos-episodios", label: "Próximos", icon: ListVideo },
  { href: "/app/biblioteca", label: "Biblioteca", icon: Library, tab: true },
  { href: "/app/lista-desejos", label: "Quero ver", icon: Bookmark },
  { href: "/app/recomendacoes", label: "Para você", icon: Sparkles },
  { href: "/app/top-10", label: "Top 10", icon: Trophy },
  { href: "/app/clube", label: "Clube", icon: Popcorn, tab: true },
  { href: "/app/perfil", label: "Perfil", icon: User },
];
const TABS = ITEMS.filter((i) => i.tab);

type IsActive = (href: string, exact?: boolean) => boolean;
const none: IsActive = () => false;

function useActive(): IsActive {
  const path = usePathname();
  return (href: string, exact?: boolean) => (exact ? path === href : path === href || path.startsWith(`${href}/`));
}

// usePathname só existe em tempo de requisição: a navegação prerenderiza sem destaque e o destaque chega via Suspense.
function withActive(View: (p: { isActive: IsActive }) => React.ReactElement) {
  function Live() {
    return <View isActive={useActive()} />;
  }
  return function Nav() {
    return (
      <Suspense fallback={<View isActive={none} />}>
        <Live />
      </Suspense>
    );
  };
}

function SidebarView({ isActive }: { isActive: IsActive }) {
  return (
    <nav aria-label="Principal" className="sticky top-0 hidden h-dvh w-[calc(14rem+var(--safe-left))] shrink-0 flex-col border-r border-subtle pt-[calc(1.5rem+var(--safe-top))] pr-4 pb-[calc(1.5rem+var(--safe-bottom))] pl-[calc(1rem+var(--safe-left))] md:flex">
      <Link href="/app" className="t-title mb-8 px-2 text-2xl">
        Cinelog
      </Link>
      {ITEMS.map(({ href, label, icon: Icon, exact }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href, exact) ? "page" : undefined}
          className="flex items-center gap-4 px-2 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
        >
          <Icon aria-hidden className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function BottomNavView({ isActive }: { isActive: IsActive }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-subtle bg-background pr-(--safe-right) pb-(--safe-bottom) pl-(--safe-left) md:hidden"
    >
      {TABS.map(({ href, label, icon: Icon, exact }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href, exact) ? "page" : undefined}
          className={cn(
            // Traço acima da aba ativa, além da cor: o estado não depende só de cor.
            "relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium tracking-wide text-muted-foreground transition-colors",
            "before:absolute before:inset-x-6 before:top-0 before:h-0.5 before:bg-transparent",
            "aria-[current=page]:text-foreground aria-[current=page]:before:bg-foreground",
          )}
        >
          <Icon aria-hidden className="size-5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export const AppSidebar = withActive(SidebarView);
export const AppBottomNav = withActive(BottomNavView);

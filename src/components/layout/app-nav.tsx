"use client";

import { Bookmark, Home, Library, ListVideo, Popcorn, Search, Sparkles, Trophy, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense } from "react";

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
type ViewProps = { isActive: IsActive; onReset: () => void };
const none: IsActive = () => false;

function useActive(): IsActive {
  const path = usePathname();
  return (href: string, exact?: boolean) => (exact ? path === href : path === href || path.startsWith(`${href}/`));
}

// usePathname só existe em tempo de requisição: a navegação prerenderiza sem destaque e o destaque chega via Suspense.
function withActive(View: (p: ViewProps) => React.ReactElement) {
  function Live({ onReset }: { onReset: () => void }) {
    return <View isActive={useActive()} onReset={onReset} />;
  }
  return function Nav({ onReset }: { onReset: () => void }) {
    return (
      <Suspense fallback={<View isActive={none} onReset={onReset} />}>
        <Live onReset={onReset} />
      </Suspense>
    );
  };
}

/** Item da navegação. Tocar na seção em que já se está zera a página: estado, filtros da URL, rolagem e dados. */
function NavItem({ href, active, onReset, className, children }: { href: string; active: boolean; onReset: () => void; className: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      prefetch
      aria-current={active ? "page" : undefined}
      className={className}
      onClick={(e) => {
        if (!active || e.metaKey || e.ctrlKey || e.shiftKey) return;
        onReset();
        window.scrollTo({ top: 0 });
        // Numa subpágina ou com filtros, o próprio link leva à raiz da seção, já com dados novos.
        if (location.pathname === href && !location.search) {
          e.preventDefault();
          router.refresh();
        }
      }}
    >
      {children}
    </Link>
  );
}

function SidebarView({ isActive, onReset }: ViewProps) {
  return (
    <nav aria-label="Principal" className="sticky top-0 hidden h-dvh w-[calc(14rem+var(--safe-left))] shrink-0 flex-col border-r glass pt-[calc(1.5rem+var(--safe-top))] pr-4 pb-[calc(1.5rem+var(--safe-bottom))] pl-[calc(1rem+var(--safe-left))] md:flex">
      <Link href="/app" className="t-title mb-8 px-2 text-2xl">
        Cinelog
      </Link>
      {ITEMS.map(({ href, label, icon: Icon, exact }) => (
        <NavItem
          key={href}
          href={href}
          active={isActive(href, exact)}
          onReset={onReset}
          className="flex items-center gap-4 px-2 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
        >
          <Icon aria-hidden className="size-4" />
          {label}
        </NavItem>
      ))}
    </nav>
  );
}

function BottomNavView({ isActive, onReset }: ViewProps) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t glass pr-(--safe-right) pb-(--safe-bottom) pl-(--safe-left) md:hidden"
    >
      {TABS.map(({ href, label, icon: Icon, exact }) => (
        <NavItem
          key={href}
          href={href}
          active={isActive(href, exact)}
          onReset={onReset}
          // Traço acima da aba ativa, além da cor: o estado não depende só de cor.
          className="relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium tracking-wide text-muted-foreground transition-colors before:absolute before:inset-x-6 before:top-0 before:h-0.5 before:bg-transparent aria-[current=page]:text-foreground aria-[current=page]:before:bg-foreground"
        >
          <Icon aria-hidden className="size-5" />
          {label}
        </NavItem>
      ))}
    </nav>
  );
}

export const AppSidebar = withActive(SidebarView);
export const AppBottomNav = withActive(BottomNavView);

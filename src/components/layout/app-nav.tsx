"use client";

import { Bookmark, Home, Library, ListVideo, Popcorn, Search, Sparkles, Trophy, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

// `motion`: gesto do ícone ao ser selecionado (globals.css). `tab`: entra na barra inferior do celular. Quatro abas; o resto entra pelo Início, pela Biblioteca e pelo avatar (Perfil).
const ITEMS = [
  { href: "/app", label: "Início", motion: "nav-hop", icon: Home, exact: true, tab: true },
  { href: "/app/buscar", label: "Buscar", motion: "nav-sweep", icon: Search, tab: true },
  { href: "/app/proximos-episodios", label: "Próximos", motion: "nav-hop", icon: ListVideo },
  { href: "/app/biblioteca", label: "Biblioteca", motion: "nav-lean", icon: Library, tab: true },
  { href: "/app/lista-desejos", label: "Quero ver", motion: "nav-hop", icon: Bookmark },
  { href: "/app/recomendacoes", label: "Para você", motion: "nav-sweep", icon: Sparkles },
  { href: "/app/top-10", label: "Top 10", motion: "nav-hop", icon: Trophy },
  { href: "/app/clube", label: "Clube", motion: "nav-shake", icon: Popcorn, tab: true },
  { href: "/app/perfil", label: "Perfil", motion: "nav-hop", icon: User },
];
const TABS = ITEMS.filter((i) => i.tab);

type IsActive = (href: string, exact?: boolean) => boolean;
type ViewProps = { isActive: IsActive; onReset: () => void; onTap?: (href: string) => void };
const none: IsActive = () => false;

function useActive(): { isActive: IsActive; onTap: (href: string) => void } {
  const current = usePathname();
  // A aba tocada acende na hora, antes de a página chegar; quando a rota muda, vale a rota.
  const [tapped, setTapped] = useState<string | null>(null);
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    setTapped(null);
  }
  const path = tapped ?? current;
  const isActive: IsActive = (href: string, exact?: boolean) => (exact ? path === href : path === href || path.startsWith(`${href}/`));
  return { isActive, onTap: setTapped };
}

// usePathname só existe em tempo de requisição: a navegação prerenderiza sem destaque e o destaque chega via Suspense.
function withActive(View: (p: ViewProps) => React.ReactElement) {
  function Live({ onReset }: { onReset: () => void }) {
    return <View {...useActive()} onReset={onReset} />;
  }
  return function Nav({ onReset }: { onReset: () => void }) {
    return (
      <Suspense fallback={<View isActive={none} onReset={onReset} />}>
        <Live onReset={onReset} />
      </Suspense>
    );
  };
}

/** A página desliza para o lado em que a aba está na barra. Fora das abas (detalhe do título), qualquer aba é uma volta. */
const isForward = (isActive: IsActive, href: string) => {
  const from = ITEMS.findIndex((i) => isActive(i.href, i.exact));
  return from >= 0 && ITEMS.findIndex((i) => i.href === href) > from;
};

/** Item da navegação. Tocar na seção em que já se está zera a página: estado, filtros da URL, rolagem e dados. */
function NavItem({ href, active, forward, onReset, onTap, className, children }: { href: string; active: boolean; forward: boolean; onReset: () => void; onTap?: (href: string) => void; className: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      prefetch
      transitionTypes={[forward ? "tab-next" : "tab-prev"]}
      aria-current={active ? "page" : undefined}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (!active) return onTap?.(href);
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

function SidebarView({ isActive, onReset, onTap }: ViewProps) {
  return (
    <nav aria-label="Principal" style={{ viewTransitionName: "app-sidebar" }} className="vt-fixed sticky top-0 hidden h-dvh w-[calc(14rem+var(--safe-left))] shrink-0 flex-col border-r glass pt-[calc(1.5rem+var(--safe-top))] pr-4 pb-[calc(1.5rem+var(--safe-bottom))] pl-[calc(1rem+var(--safe-left))] md:flex">
      <Link href="/app" className="t-title mb-8 px-2 text-2xl">
        Cinelog
      </Link>
      {ITEMS.map(({ href, label, motion, icon: Icon, exact }) => (
        <NavItem
          key={href}
          href={href}
          active={isActive(href, exact)}
          forward={isForward(isActive, href)}
          onReset={onReset}
          onTap={onTap}
          className="flex items-center gap-4 px-2 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-rating"
        >
          <Icon aria-hidden data-nav-icon={motion} className="size-4" />
          {label}
        </NavItem>
      ))}
    </nav>
  );
}

/** Encolhe ao rolar para baixo (mais espaço para o conteúdo) e volta ao rolar para cima ou chegar ao topo. */
function useCompact() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      // Limitado ao fim da página: o repique elástico do iOS não conta como rolar para cima.
      const y = Math.min(Math.max(window.scrollY, 0), document.documentElement.scrollHeight - window.innerHeight);
      if (Math.abs(y - last) < 8 && y > 0) return;
      setCompact(y > last && y > 48);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return compact;
}

function BottomNavView({ isActive, onReset, onTap }: ViewProps) {
  const compact = useCompact();
  const index = TABS.findIndex((t) => isActive(t.href, t.exact));
  return (
    <nav
      aria-label="Principal"
      data-compact={compact || undefined}
      style={{ viewTransitionName: "app-nav" }}
      // Flutua sobre o conteúdo, com folga das bordas e do indicador de início do aparelho.
      className="vt-fixed fixed right-[calc(1rem+var(--safe-right))] bottom-[max(0.75rem,calc(var(--safe-bottom)-0.5rem))] left-[calc(1rem+var(--safe-left))] z-40 mx-auto grid max-w-sm grid-cols-4 group/bar origin-bottom rounded-full border glass p-1 shadow-[0_8px_32px_rgb(0_0_0/0.5)] transition-transform duration-400 ease-spring has-focus-visible:scale-100 data-compact:scale-[0.8] md:hidden"
    >
      {/* Marcador que desliza até a aba ativa: o estado não depende só de cor. */}
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/4)] rounded-full bg-rating/12 transition-[translate,opacity] duration-400 ease-spring"
        style={{ translate: `${Math.max(index, 0) * 100}%`, opacity: index < 0 ? 0 : 1 }}
      />
      {TABS.map(({ href, label, motion, icon: Icon, exact }) => (
        <NavItem
          key={href}
          href={href}
          active={isActive(href, exact)}
          forward={isForward(isActive, href)}
          onReset={onReset}
          onTap={onTap}
          className="relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-full text-xs font-medium tracking-wide text-muted-foreground transition-colors aria-[current=page]:text-rating"
        >
          <Icon aria-hidden data-nav-icon={motion} className="size-5 transition-[translate,scale] duration-400 ease-spring group-data-compact/bar:translate-y-2.5 group-data-compact/bar:scale-125" />
          <span className="transition-opacity duration-200 group-data-compact/bar:opacity-0">{label}</span>
        </NavItem>
      ))}
    </nav>
  );
}

export const AppSidebar = withActive(SidebarView);
export const AppBottomNav = withActive(BottomNavView);

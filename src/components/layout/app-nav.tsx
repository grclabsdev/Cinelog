"use client";

import { Bookmark, Home, Library, ListVideo, Popcorn, Sparkles, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/app", label: "Início", icon: Home, exact: true },
  { href: "/app/proximos-episodios", label: "Próximos", icon: ListVideo },
  { href: "/app/biblioteca", label: "Biblioteca", icon: Library },
  { href: "/app/lista-desejos", label: "Quero ver", icon: Bookmark },
  { href: "/app/recomendacoes", label: "Para você", icon: Sparkles },
  { href: "/app/clube", label: "Clube", icon: Popcorn },
  { href: "/app/perfil", label: "Perfil", icon: User },
];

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
    <nav aria-label="Principal" className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-1 border-r border-subtle bg-surface p-4 md:flex">
      <Link href="/app" className="mb-6 px-2 font-heading text-xl font-bold">
        Cine<span className="text-rating">Log</span>
      </Link>
      {ITEMS.map(({ href, label, icon: Icon, exact }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href, exact) ? "page" : undefined}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground aria-[current=page]:bg-elevated aria-[current=page]:text-foreground"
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
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-7 border-t border-subtle bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {ITEMS.map(({ href, label, icon: Icon, exact }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href, exact) ? "page" : undefined}
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] text-muted-foreground",
            "aria-[current=page]:text-foreground",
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

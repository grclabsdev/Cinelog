import { AppBottomNav, AppSidebar } from "@/components/layout/app-nav";

// Shell estático (prerenderizado). Cada página verifica sessão + acesso no servidor, dentro do Suspense do loading.tsx.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh">
      <AppSidebar />
      <main id="conteudo" className="min-w-0 flex-1 pt-[calc(1rem+var(--safe-top))] pr-[calc(1rem+var(--safe-right))] pb-[calc(6rem+var(--safe-bottom))] pl-[calc(1rem+var(--safe-left))] md:pt-[calc(1.5rem+var(--safe-top))] md:pr-[calc(2rem+var(--safe-right))] md:pb-[calc(2.5rem+var(--safe-bottom))] md:pl-8">{children}</main>
      <AppBottomNav />
    </div>
  );
}

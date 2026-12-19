import { AppBottomNav, AppSidebar } from "@/components/layout/app-nav";

// Shell estático (prerenderizado). Cada página verifica sessão + acesso no servidor, dentro do Suspense do loading.tsx.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh">
      <AppSidebar />
      <main id="conteudo" className="min-w-0 flex-1 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-8 md:pt-6 md:pb-10">{children}</main>
      <AppBottomNav />
    </div>
  );
}

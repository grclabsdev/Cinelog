import { AppBottomNav, AppSidebar } from "@/components/layout/app-nav";

// Shell estático (prerenderizado). Cada página verifica sessão + acesso no servidor, dentro do Suspense do loading.tsx.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh">
      <AppSidebar />
      <main className="min-w-0 flex-1 px-4 pt-6 pb-24 md:px-8 md:pb-10">{children}</main>
      <AppBottomNav />
    </div>
  );
}

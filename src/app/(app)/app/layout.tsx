import { AppShell } from "@/components/layout/app-shell";

// Shell estático (prerenderizado). Cada página verifica sessão + acesso no servidor, dentro do Suspense do loading.tsx.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return <AppShell>{children}</AppShell>;
}

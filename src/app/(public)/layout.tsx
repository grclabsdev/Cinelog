import Link from "next/link";
import { BackButton } from "@/components/layout/back-button";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-safe pt-[calc(1rem+var(--safe-top))] pb-4">
        <div className="flex items-center gap-4">
          <BackButton home="/" />
          <Link href="/" className="t-title text-2xl">
            Cinelog
          </Link>
        </div>
        <Link href="/entrar" className="-mr-2 inline-flex min-h-12 items-center px-2 text-sm text-muted-foreground hover:text-foreground">
          Entrar
        </Link>
      </header>
      <main id="conteudo" className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-safe">{children}</main>
      <footer className="mx-auto w-full max-w-5xl px-safe pt-8 pb-[calc(2rem+var(--safe-bottom))] text-xs text-muted-foreground">
        <Link href="/creditos" className="hover:text-foreground">
          Créditos e TMDB
        </Link>
      </footer>
    </div>
  );
}

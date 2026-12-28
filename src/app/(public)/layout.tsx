import Link from "next/link";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6">
        <Link href="/" className="t-title text-2xl">
          Cinelog
        </Link>
        <Link href="/entrar" className="-mr-2 inline-flex min-h-12 items-center px-2 text-sm text-muted-foreground hover:text-foreground">
          Entrar
        </Link>
      </header>
      <main id="conteudo" className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6">{children}</main>
      <footer className="mx-auto w-full max-w-5xl px-6 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-xs text-muted-foreground">
        <Link href="/creditos" className="hover:text-foreground">
          Créditos e TMDB
        </Link>
      </footer>
    </div>
  );
}

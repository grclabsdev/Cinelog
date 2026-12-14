import Link from "next/link";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <Link href="/" className="font-heading text-xl font-bold">
          Cine<span className="text-rating">Log</span>
        </Link>
        <Link href="/entrar" className="text-sm text-muted-foreground hover:text-foreground">
          Entrar
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5">{children}</main>
      <footer className="mx-auto w-full max-w-5xl px-5 py-8 text-xs text-muted-foreground">
        <Link href="/creditos" className="hover:text-foreground">
          Créditos e TMDB
        </Link>
      </footer>
    </div>
  );
}

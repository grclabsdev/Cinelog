import Link from "next/link";
import { BackButton } from "@/components/layout/back-button";

export default function NotFound() {
  return (
    <main id="conteudo" className="mx-auto max-w-md space-y-4 px-safe py-24 text-center">
      <BackButton home="/" />
      <h1 className="text-4xl font-extrabold">Página não encontrada</h1>
      <p className="text-muted-foreground">O endereço não existe ou você não tem acesso a ele.</p>
      <Link href="/" className="text-sm text-watchlist hover:underline">Voltar ao início</Link>
    </main>
  );
}

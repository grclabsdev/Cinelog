import { Bookmark, Check, ListVideo, Star, Users } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

const FEATURES = [
  { icon: Check, color: "text-watched", title: "Registre o que viu", text: "Filmes e episódios, com data, nota de 0 a 5 e comentário só seu." },
  { icon: ListVideo, color: "text-foreground", title: "Saiba onde parou", text: "O próximo episódio de cada série, sem pular lacunas." },
  { icon: Bookmark, color: "text-watchlist", title: "Guarde para depois", text: "Uma lista de desejos com onde assistir no Brasil." },
  { icon: Users, color: "text-foreground", title: "Escolha em família", text: "Grupos privados para votar no próximo filme." },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col justify-center gap-16 py-10">
      <section className="max-w-2xl space-y-6">
        <p className="inline-flex items-center gap-2 rounded-full border border-subtle px-3 py-1 text-xs text-muted-foreground">
          <Star aria-hidden className="size-3.5 fill-rating text-rating" /> Privado por padrão. Nada de feed, nada de seguidores.
        </p>
        <h1 className="text-4xl leading-[1.05] font-extrabold sm:text-6xl">Seu diário pessoal de filmes e séries.</h1>
        <p className="text-lg text-muted-foreground">
          Encontre, assista, registre, avalie e descubra o próximo. O CineLog é só para convidados: peça acesso e o administrador libera.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/solicitar-acesso" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
            Solicitar acesso
          </Link>
          <Link href="/entrar" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 px-5" })}>
            Já tenho acesso
          </Link>
        </div>
      </section>
      <ul className="grid gap-4 sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, color, title, text }) => (
          <li key={title} className="rounded-xl border border-subtle bg-surface p-5">
            <Icon aria-hidden className={`mb-3 size-5 ${color}`} />
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

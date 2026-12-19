import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

const FEATURES = [
  { title: "Registre o que viu", text: "Filmes e episódios, com data, nota de 0 a 5 e comentário só seu." },
  { title: "Saiba onde parou", text: "O próximo episódio de cada série, sem pular lacunas." },
  { title: "Guarde para depois", text: "Uma lista do que você quer ver, com onde assistir no Brasil." },
  { title: "Escolha em família", text: "Grupos privados para votar no próximo filme." },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col justify-center gap-16 py-10">
      <section className="max-w-2xl space-y-6">
        <h1 className="text-5xl leading-[0.95] font-extrabold sm:text-7xl">Seu diário pessoal de filmes e séries.</h1>
        <p className="text-lg text-muted-foreground">
          Encontre, assista, registre, avalie e descubra o próximo. Privado por padrão: sem feed, sem seguidores. O CineLog é só para convidados: peça acesso e o administrador libera.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/solicitar-acesso" className={buttonVariants({ size: "lg", className: "h-12 px-5" })}>
            Solicitar acesso
          </Link>
          <Link href="/entrar" className={buttonVariants({ size: "lg", variant: "outline", className: "h-12 px-5" })}>
            Já tenho acesso
          </Link>
        </div>
      </section>
      <ul aria-label="O que o CineLog faz" className="grid border-t border-subtle sm:grid-cols-2 sm:gap-x-8">
        {FEATURES.map(({ title, text }) => (
          <li key={title} className="border-b border-subtle py-5">
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

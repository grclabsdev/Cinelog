import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sem conexão" };

export default function Offline() {
  return (
    <main id="conteudo" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-safe pt-(--safe-top) pb-(--safe-bottom) text-center">
      <h1 className="text-2xl font-bold">Você está sem conexão</h1>
      <p className="text-muted-foreground">
        O CineLog não guarda seus dados pessoais no dispositivo. Assim que a conexão voltar, é só recarregar a página.
      </p>
    </main>
  );
}

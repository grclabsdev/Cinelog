import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";

// Logo oficial do TMDB: o arquivo aprovado vai em public/brand/tmdb.svg (README → Créditos TMDB).
const hasTmdbLogo = existsSync(join(process.cwd(), "public/brand/tmdb.svg"));

export const metadata: Metadata = { title: "Créditos" };

export default function Creditos() {
  return (
    <article className="max-w-2xl space-y-6 py-10">
      <h1 className="text-3xl font-bold">Créditos</h1>
      <p className="text-muted-foreground">
        O CineLog é um diário pessoal e privado de filmes e séries. Metadados, imagens, notas gerais e informações de onde assistir vêm do TMDB.
      </p>
      <section className="space-y-3 rounded-xl border border-subtle bg-surface p-5">
        {hasTmdbLogo ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo oficial sem alteração, menor que a marca CineLog
          <img src="/brand/tmdb.svg" alt="The Movie Database (TMDB)" width={120} height={16} className="h-4 w-auto" />
        ) : (
          <p className="font-semibold">The Movie Database (TMDB)</p>
        )}
        <p className="text-sm">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        <p className="text-sm text-muted-foreground">
          Disponibilidade em plataformas de streaming informada pelo TMDB (dados da JustWatch) e pode mudar sem aviso.
        </p>
      </section>
    </article>
  );
}

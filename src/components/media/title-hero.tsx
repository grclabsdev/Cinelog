import { ExpandTarget } from "./expand";
import { Poster, type PosterStamp } from "./poster";
import { TmdbImage } from "./tmdb-image";

/** Hero de ponta a ponta do detalhe: a arte passa por baixo da barra de status e o título ocupa o primeiro plano. */
export function TitleHero({
  title,
  posterPath,
  backdropPath,
  stamp,
  children,
}: {
  title: string;
  posterPath: string | null;
  backdropPath?: string | null;
  stamp?: PosterStamp | null;
  children?: React.ReactNode;
}) {
  return (
    // As margens negativas anulam as do <main> (AppShell) e o espaço do botão Voltar.
    <header className="relative isolate -mt-[calc(4.25rem+var(--safe-top))] -mr-[calc(1rem+var(--safe-right))] -ml-[calc(1rem+var(--safe-left))] flex min-h-[72svh] flex-col justify-end overflow-hidden md:-mt-[calc(4.75rem+var(--safe-top))] md:-mr-[calc(2rem+var(--safe-right))] md:-ml-8">
      <div aria-hidden className="absolute inset-0 -z-10">
        {/* Sem imagem de fundo (ou antes de ela chegar), o próprio pôster desfocado preenche a cena. */}
        {posterPath && <TmdbImage kind="poster" src={posterPath} alt="" fill sizes="64px" className="scale-125 object-cover opacity-50 blur-2xl" />}
        {backdropPath && <TmdbImage kind="backdrop" src={backdropPath} alt="" fill priority sizes="100vw" className="object-cover object-top" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 via-45% to-transparent" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background/70 to-transparent" />
      </div>
      <div className="pt-[calc(6rem+var(--safe-top))] pr-[calc(1rem+var(--safe-right))] pb-8 pl-[calc(1rem+var(--safe-left))] md:pr-[calc(2rem+var(--safe-right))] md:pl-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 sm:flex-row sm:items-end sm:gap-8">
          <ExpandTarget>
            <div className="relative w-32 shrink-0 rounded-sm shadow-2xl shadow-black/60 sm:w-48">
              {/* Mesma imagem pequena da lista, já em cache: a expansão nunca passa por um quadro vazio. */}
              {posterPath && <TmdbImage kind="poster" src={posterPath} alt="" fill sizes="64px" className="rounded-sm object-cover" />}
              <Poster path={posterPath} title={title} priority sizes="(min-width: 640px) 192px, 128px" stamp={stamp} className={posterPath ? "bg-transparent" : undefined} />
            </div>
          </ExpandTarget>
          <div className="min-w-0 flex-1 space-y-2">
            <h1 data-poster={posterPath ?? undefined} className="text-4xl font-extrabold text-shadow-lg/40">{title}</h1>
            {children}
          </div>
        </div>
      </div>
    </header>
  );
}

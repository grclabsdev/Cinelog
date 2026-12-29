import { cn } from "@/lib/utils";
import { ExpandTarget } from "./expand";
import { Poster, type PosterStamp } from "./poster";
import { TmdbImage } from "./tmdb-image";

/** Hero de ponta a ponta do detalhe: a arte passa por baixo da barra de status; título, dados básicos e nota ficam no pé. */
export function TitleHero({
  title,
  eyebrow,
  posterPath,
  art,
  artKind = "backdrop",
  stamp,
  aside,
  children,
}: {
  title: string;
  /** Linha acima do título; no episódio, a série. */
  eyebrow?: React.ReactNode;
  /** Pôster pequeno ao lado do título. Sem ele (episódio), a arte fica sozinha. */
  posterPath: string | null;
  art?: string | null;
  artKind?: "backdrop" | "still";
  stamp?: PosterStamp | null;
  /** Nota geral, à direita do título. */
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    // As margens negativas anulam as do <main> (AppShell) e o espaço do botão Voltar.
    <header className={cn("relative isolate -mt-[calc(4.25rem+var(--safe-top))] -mr-[calc(1rem+var(--safe-right))] -ml-[calc(1rem+var(--safe-left))] flex flex-col justify-end overflow-hidden md:-mt-[calc(4.75rem+var(--safe-top))] md:-mr-[calc(2rem+var(--safe-right))] md:-ml-8", artKind === "still" ? "min-h-[38svh]" : "min-h-[44svh]")}>
      <div aria-hidden className="absolute inset-0 -z-10">
        {/* Sem imagem de fundo (ou antes de ela chegar), o próprio pôster desfocado preenche a cena. */}
        {posterPath && <TmdbImage kind="poster" src={posterPath} alt="" fill sizes="64px" className="scale-125 object-cover opacity-50 blur-2xl" />}
        {art && <TmdbImage kind={artKind} src={art} alt="" fill priority sizes="100vw" className="object-cover object-top" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 via-35% to-transparent" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background/70 to-transparent" />
      </div>
      <div className="pt-[calc(6rem+var(--safe-top))] pr-[calc(1rem+var(--safe-right))] pb-4 pl-[calc(1rem+var(--safe-left))] md:pr-[calc(2rem+var(--safe-right))] md:pl-8">
        <div className="mx-auto flex w-full max-w-3xl items-end gap-4">
          {posterPath && (
            <ExpandTarget>
              <div className="relative w-16 shrink-0 rounded-sm shadow-2xl shadow-black/60 sm:w-28">
                {/* Mesma imagem pequena da lista, já em cache: a expansão nunca passa por um quadro vazio. */}
                <TmdbImage kind="poster" src={posterPath} alt="" fill sizes="64px" className="rounded-sm object-cover" />
                <Poster path={posterPath} title={title} priority sizes="(min-width: 640px) 112px, 64px" stamp={stamp} className="bg-transparent" />
              </div>
            </ExpandTarget>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            {eyebrow && <p className="t-label">{eyebrow}</p>}
            <h1 data-poster={posterPath ?? undefined} className="text-3xl font-extrabold text-balance text-shadow-lg/40 sm:text-4xl">{title}</h1>
            {children}
          </div>
          {aside}
        </div>
      </div>
    </header>
  );
}

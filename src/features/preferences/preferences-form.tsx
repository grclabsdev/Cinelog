"use client";

import { Check, X } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Label } from "@/components/ui/label";
import { logoLoader } from "@/lib/tmdb-image";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { savePreferencesAction, skipOnboardingAction } from "./actions";

type Provider = { id: number; name: string; logoPath: string | null };
type GenreType = "INCLUDE" | "EXCLUDE";
type Mode = "OWN_PLATFORMS_ONLY" | "ALLOW_OTHER_PLATFORMS";

const FEATURED = 18;
const NEXT: Record<string, GenreType | undefined> = { none: "INCLUDE", INCLUDE: "EXCLUDE", EXCLUDE: undefined };

export function PreferencesForm({
  providers,
  genres,
  timezones,
  initial,
  onboarding = false,
}: {
  providers: Provider[];
  genres: { id: number; name: string }[];
  timezones: string[];
  initial: { providerIds: number[]; mode: Mode; genres: { genreId: number; type: GenreType }[]; timezone: string };
  onboarding?: boolean;
}) {
  const [selected, setSelected] = useState(new Set(initial.providerIds));
  const [mode, setMode] = useState<Mode>(initial.mode);
  const [genrePref, setGenrePref] = useState(new Map(initial.genres.map((g) => [g.genreId, g.type])));
  const [timezone, setTimezone] = useState(initial.timezone);
  const [showAll, setShowAll] = useState(false);
  const { pending, status, run } = useAction();
  const [skipping, startSkip] = useTransition();

  // Plataformas já escolhidas aparecem mesmo fora do destaque.
  const visible = showAll ? providers : providers.filter((p, i) => i < FEATURED || selected.has(p.id));

  const toggleProvider = (id: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const cycleGenre = (id: number) =>
    setGenrePref((m) => {
      const n = new Map(m);
      const next = NEXT[m.get(id) ?? "none"];
      if (next) n.set(id, next);
      else n.delete(id);
      return n;
    });

  const save = () =>
    !pending &&
    run(
      () => savePreferencesAction({
        providerIds: [...selected],
        availabilityMode: mode,
        genres: [...genrePref].map(([genreId, type]) => ({ genreId, type })),
        timezone,
        finishOnboarding: onboarding,
      }),
      // No onboarding o sucesso leva ao Início; fora dele o aviso sai na hora.
      onboarding ? { hold: true } : { success: "Preferências salvas", optimistic: () => {} },
    );

  return (
    <form
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <fieldset className="space-y-4">
        <legend className="font-semibold">Plataformas que você assina</legend>
        <p className="text-sm text-muted-foreground">Lista de provedores do TMDB para o Brasil. A disponibilidade de cada título pode mudar.</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {visible.map((p) => {
            const on = selected.has(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleProvider(p.id)}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-2 rounded-lg glass-tile px-2 py-2 text-left text-sm hover:bg-elevated",
                    "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    on && "border-watched! bg-watched/10",
                  )}
                >
                  {p.logoPath ? (
                    <Image loader={logoLoader} src={p.logoPath} alt="" width={28} height={28} className="rounded" />
                  ) : (
                    <span className="size-8 rounded bg-elevated" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  {on && <Check aria-hidden className="size-4 text-watched" />}
                </button>
              </li>
            );
          })}
        </ul>
        {providers.length > FEATURED && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Mostrar menos" : `Ver todas (${providers.length})`}
          </Button>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-semibold">Recomendações</legend>
        {(
          [
            ["OWN_PLATFORMS_ONLY", "Só nas minhas plataformas", "Indica apenas títulos confirmados pelo TMDB nas plataformas que você marcou."],
            ["ALLOW_OTHER_PLATFORMS", "Também em outras plataformas", "Indica qualquer título e mostra onde ele está disponível."],
          ] as const
        ).map(([value, title, text]) => (
          <label key={value} className={cn("flex cursor-pointer gap-4 rounded-lg glass-tile p-4", mode === value && "border-foreground!")}>
            <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="mt-1 size-4" />
            <span>
              <span className="block text-sm font-medium">{title}</span>
              <span className="block text-sm text-muted-foreground">{text}</span>
            </span>
          </label>
        ))}
        {mode === "OWN_PLATFORMS_ONLY" && selected.size === 0 && (
          <p role="status" className="text-sm text-rating">Marque pelo menos uma plataforma para receber indicações neste modo.</p>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-semibold">Gêneros (opcional)</legend>
        <p className="text-sm text-muted-foreground">Toque uma vez para “gosto”, duas para “não quero ver”, três para voltar ao neutro.</p>
        <ul className="flex flex-wrap gap-2">
          {genres.map((g) => {
            const v = genrePref.get(g.id);
            const state = v === "INCLUDE" ? "gosto" : v === "EXCLUDE" ? "não quero ver" : "neutro";
            return (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => cycleGenre(g.id)}
                  aria-label={`${g.name}: ${state}`}
                  className={cn(
                    "inline-flex min-h-10 pointer-coarse:min-h-12 pointer-coarse:px-4 items-center gap-1 rounded-sm border border-subtle px-4 text-sm text-muted-foreground hover:text-foreground",
                    "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    v === "INCLUDE" && "border-watched text-foreground",
                    v === "EXCLUDE" && "border-danger text-foreground line-through decoration-danger",
                  )}
                >
                  {v === "INCLUDE" && <Check aria-hidden className="size-3.5 text-watched" />}
                  {v === "EXCLUDE" && <X aria-hidden className="size-3.5 text-danger" />}
                  {g.name}
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-medium">Região</p>
          <p className="text-sm text-muted-foreground">Brasil (BR)</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tz">Fuso horário</Label>
          <select
            id="tz"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-input/30 px-2 text-base pointer-coarse:h-12 md:text-sm"
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>
      </div>

      {/* No onboarding a lista é longa: as ações ficam presas acima da barra inferior, sempre ao alcance. */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-center gap-2 sm:justify-start",
          onboarding &&
            "sticky bottom-[calc(5.5rem+var(--safe-bottom))] z-30 -mx-2 rounded-2xl border glass p-2 max-sm:[&>*]:flex-1 md:bottom-4",
        )}
      >
        <SubmitButton type="submit" status={onboarding ? status : undefined} message="Tudo pronto" disabled={skipping}>{onboarding ? "Concluir configuração" : "Salvar preferências"}</SubmitButton>
        {onboarding && !status && (
          <SubmitButton variant="ghost" status={skipping ? "pending" : undefined} onClick={() => startSkip(() => skipOnboardingAction())}>
            Pular por agora
          </SubmitButton>
        )}
      </div>
    </form>
  );
}

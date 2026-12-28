import { EmptyArt, type EmptyArtKind } from "@/components/art/empty-art";

/** Número grande com rótulo pequeno: o dado que a pessoa procura primeiro. */
export function Stat({ value, label, className }: { value: React.ReactNode; label: React.ReactNode; className?: string }) {
  return (
    <p className={className}>
      <span className="t-stat block">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </p>
  );
}

export function PageHeader({ title, description, stat, children }: { title: string; description?: string; stat?: { value: number; label: string }; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1 space-y-2">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
      </div>
      {stat && <Stat {...stat} className="text-right" />}
      {children}
    </header>
  );
}

export function EmptyState({ title, text, children, art }: { title: string; text: string; children?: React.ReactNode; art?: EmptyArtKind }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      {art && <EmptyArt kind={art} className="mb-1 w-28 sm:w-32" />}
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
      {children && <div className="flex flex-wrap justify-center gap-2 pt-1">{children}</div>}
    </div>
  );
}

/**
 * Ilustrações dos estados vazios: sala sem público, balde de pipoca vazio, refri derramado.
 * Vetor geométrico na paleta da sala (traço marfim secundário, preenchimento elevado). Decorativas.
 */
const line = { fill: "none", stroke: "var(--text-secondary)", strokeWidth: 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const solid = { fill: "var(--bg-elevated)", stroke: "var(--text-secondary)", strokeWidth: 1.5, strokeLinejoin: "round" as const };

function Seats({ y, n, w, gap }: { y: number; n: number; w: number; gap: number }) {
  const x0 = (200 - (n * w + (n - 1) * gap)) / 2;
  return Array.from({ length: n }, (_, i) => {
    const x = x0 + i * (w + gap);
    return (
      <g key={i}>
        <rect x={x} y={y} width={w} height={w * 0.8} rx={3} {...solid} />
        <rect x={x - 1.5} y={y + w * 0.7} width={w + 3} height={w * 0.3} rx={2} {...solid} />
      </g>
    );
  });
}

function Sala() {
  return (
    <>
      {/* Tela acesa, ninguém na plateia. */}
      <path d="M36 14 Q100 6 164 14 L164 52 Q100 45 36 52 Z" fill="var(--text-primary)" fillOpacity={0.08} stroke="var(--text-secondary)" strokeWidth={1.5} />
      <Seats y={70} n={6} w={18} gap={7} />
      <Seats y={98} n={7} w={20} gap={6} />
      <line x1={10} y1={132} x2={190} y2={132} {...line} />
    </>
  );
}

function Pipoca() {
  const top = (i: number) => 62 + (76 * i) / 5;
  const bottom = (i: number) => 74 + (52 * i) / 5;
  return (
    <>
      {[0, 2, 4].map((i) => (
        <polygon key={i} points={`${top(i)},42 ${top(i + 1)},42 ${bottom(i + 1)},124 ${bottom(i)},124`} fill="var(--bg-elevated)" />
      ))}
      <polygon points="62,42 138,42 126,124 74,124" {...line} />
      <rect x={57} y={34} width={86} height={10} rx={3} {...solid} />
      {/* Sobrou só isto no chão. */}
      {[
        [38, 126],
        [45, 124],
        [41, 120],
        [160, 127],
        [166, 125],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={3.5} fill="var(--text-primary)" fillOpacity={0.85} />
      ))}
      <line x1={14} y1={131} x2={186} y2={131} {...line} />
    </>
  );
}

function Refri() {
  return (
    <>
      {/* Poça que escorre da tampa. */}
      <path d="M112 124 Q122 114 146 118 Q176 116 184 124 Q176 131 148 130 Q122 132 112 124 Z" fill="var(--bg-elevated)" stroke="var(--text-secondary)" strokeWidth={1.5} />
      <circle cx={170} cy={110} r={2.5} {...solid} />
      <circle cx={180} cy={114} r={1.8} {...solid} />
      {/* Copo tombado. */}
      <polygon points="40,96 40,122 112,128 112,86" {...solid} />
      <polygon points="58,94.5 58,123.5 80,125.5 80,92" fill="var(--text-primary)" fillOpacity={0.1} />
      <rect x={110} y={82} width={8} height={48} rx={2} {...solid} />
      <polyline points="118,100 150,74 158,80" {...line} strokeWidth={4} />
      <line x1={14} y1={131} x2={186} y2={131} {...line} />
    </>
  );
}

const ART = { sala: Sala, pipoca: Pipoca, refri: Refri };
export type EmptyArtKind = keyof typeof ART;

export function EmptyArt({ kind, className }: { kind: EmptyArtKind; className?: string }) {
  const Art = ART[kind];
  return (
    <svg viewBox="0 0 200 140" aria-hidden focusable="false" className={className}>
      <Art />
    </svg>
  );
}

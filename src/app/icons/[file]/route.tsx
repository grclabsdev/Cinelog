import { ImageResponse } from "next/og";

// Ícones PWA gerados no build (sem binários no repositório). Marca: rolo de filme dourado sobre grafite.
const ICONS = {
  "icon-192.png": { size: 192, pad: 0.12 },
  "icon-512.png": { size: 512, pad: 0.12 },
  "maskable-512.png": { size: 512, pad: 0.24 }, // área segura do maskable
  "badge-96.png": { size: 96, pad: 0.08 },
  "apple-touch-icon.png": { size: 180, pad: 0.12 },
} as const;

export function generateStaticParams() {
  return Object.keys(ICONS).map((file) => ({ file }));
}

export async function GET(_: Request, { params }: RouteContext<"/icons/[file]">) {
  const { file } = await params;
  if (!(file in ICONS)) return new Response(null, { status: 404 });
  const { size, pad } = ICONS[file as keyof typeof ICONS];
  const reel = size * (1 - pad * 2);
  const hole = reel * 0.2;
  const ring = reel * 0.3;
  const holes = [0, 72, 144, 216, 288].map((deg) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { left: reel / 2 + Math.cos(rad) * ring - hole / 2, top: reel / 2 + Math.sin(rad) * ring - hole / 2 };
  });
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, background: "#0D0E12", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: reel, height: reel, borderRadius: reel, background: "#F5C518", position: "relative", display: "flex" }}>
          {holes.map((h, i) => (
            <div key={i} style={{ position: "absolute", left: h.left, top: h.top, width: hole, height: hole, borderRadius: hole, background: "#0D0E12" }} />
          ))}
          <div style={{ position: "absolute", left: reel / 2 - hole / 4, top: reel / 2 - hole / 4, width: hole / 2, height: hole / 2, borderRadius: hole, background: "#0D0E12" }} />
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}

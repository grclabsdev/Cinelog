import type { ImageLoaderProps } from "next/image";

/**
 * Loaders do next/image que só usam tamanhos oficiais do TMDB (/configuration → images.*_sizes),
 * sem tamanhos arbitrários nem custo de otimização no Vercel (PRD §7.8).
 * shortcut: tamanhos fixos copiados de /configuration; buscar o endpoint se o TMDB mudá-los.
 */
const make = (sizes: number[]) =>
  function loader({ src, width }: ImageLoaderProps) {
    const size = sizes.find((s) => s >= width);
    return `https://image.tmdb.org/t/p/${size ? `w${size}` : "original"}${src}`;
  };

export const posterLoader = make([92, 154, 185, 342, 500, 780]);
export const backdropLoader = make([300, 780, 1280]);
export const stillLoader = make([92, 185, 300]);
export const logoLoader = make([45, 92, 154, 185, 300, 500]);

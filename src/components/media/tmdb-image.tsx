"use client";

import Image, { type ImageProps } from "next/image";
import { backdropLoader, logoLoader, posterLoader, stillLoader } from "@/lib/tmdb-image";

// Loader é função e não atravessa a fronteira server→client; Server Components passam só o nome.
const loaders = { poster: posterLoader, backdrop: backdropLoader, still: stillLoader, logo: logoLoader };

export function TmdbImage({ kind, alt, ...props }: Omit<ImageProps, "loader"> & { kind: keyof typeof loaders }) {
  return <Image loader={loaders[kind]} alt={alt} {...props} />;
}

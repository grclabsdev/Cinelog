import { createSerwistRoute } from "@serwist/turbopack";

// Revisão do fallback offline: muda a cada deploy (Vercel) para não servir uma página antiga do precache.
const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  additionalPrecacheEntries: [{ url: "/~offline", revision }],
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
});

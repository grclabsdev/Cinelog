export { cn } from "cn"

/** redirect()/notFound() do Next viajam como exceção com digest "NEXT_…": nunca tratar como falha de rede. */
export const isNextControlFlow = (e: unknown) => typeof (e as { digest?: unknown })?.digest === "string" && (e as { digest: string }).digest.startsWith("NEXT_");

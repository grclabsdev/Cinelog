import { z } from "zod";

/** Nota pessoal 0–5 em passos de 0,5, armazenada como meios-pontos inteiros 0–10 (PRD §8.4). */
export const ratingSchema = z
  .number()
  .min(0, "A nota mínima é 0")
  .max(5, "A nota máxima é 5")
  .refine((v) => Number.isInteger(v * 2), "Use intervalos de 0,5")
  .nullable();

export function toHalfSteps(rating: number | null): number | null {
  return rating === null ? null : Math.round(ratingSchema.parse(rating)! * 2);
}

export function fromHalfSteps(halfSteps: number | null | undefined): number | null {
  return halfSteps === null || halfSteps === undefined ? null : halfSteps / 2;
}

export function formatRating(halfSteps: number | null | undefined): string {
  const v = fromHalfSteps(halfSteps);
  return v === null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Média pessoal da série: só episódios avaliados contam; nota 0 participa (PRD §8.5). */
export function seriesAverage(halfSteps: (number | null)[]): { average: number | null; count: number } {
  const rated = halfSteps.filter((h): h is number => h !== null);
  if (rated.length === 0) return { average: null, count: 0 };
  return { average: rated.reduce((a, b) => a + b, 0) / rated.length / 2, count: rated.length };
}

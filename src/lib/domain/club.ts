/** Regras do Clube do Filme (PRD §15). O banco garante unicidades; aqui ficam as regras de estado. */
export const MAX_ACTIVE_SUGGESTIONS = 2;

export type RoundStatus = "SUGGESTIONS_OPEN" | "VOTING_OPEN" | "CLOSED" | "SELECTED";

/** Mensagem de recusa, ou null se pode sugerir. */
export function suggestionBlock(status: RoundStatus, myActiveCount: number): string | null {
  if (status !== "SUGGESTIONS_OPEN") return "As sugestões desta rodada estão fechadas.";
  if (myActiveCount >= MAX_ACTIVE_SUGGESTIONS) return `Você já tem ${MAX_ACTIVE_SUGGESTIONS} sugestões ativas nesta rodada.`;
  return null;
}

export function voteBlock(status: RoundStatus, suggestion: { status: "ACTIVE" | "WITHDRAWN" } | null): string | null {
  if (status !== "VOTING_OPEN") return "A votação desta rodada não está aberta.";
  if (!suggestion || suggestion.status !== "ACTIVE") return "Sugestão inválida.";
  return null;
}

/** Contagem por sugestão e vencedores (mais de um = empate; sem votos = todos empatados). */
export function tally(suggestionIds: string[], votes: { suggestionId: string }[]) {
  const counts = new Map(suggestionIds.map((id) => [id, 0]));
  for (const v of votes) if (counts.has(v.suggestionId)) counts.set(v.suggestionId, counts.get(v.suggestionId)! + 1);
  const max = Math.max(0, ...counts.values());
  return { counts, winners: suggestionIds.filter((id) => counts.get(id) === max) };
}

/** Nota só é liberada no grupo depois que a pessoa registra que assistiu; comentário nunca (PRD §15.7). */
export function releasedRating(registeredWatch: boolean, ratingHalfSteps: number | null): { released: boolean; ratingHalfSteps: number | null } {
  return registeredWatch ? { released: true, ratingHalfSteps } : { released: false, ratingHalfSteps: null };
}

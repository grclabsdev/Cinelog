import { describe, expect, it } from "vitest";
import { releasedRating, suggestionBlock, tally, voteBlock } from "./club";

describe("sugestões", () => {
  it("recusa a terceira sugestão ativa", () => {
    expect(suggestionBlock("SUGGESTIONS_OPEN", 1)).toBeNull();
    expect(suggestionBlock("SUGGESTIONS_OPEN", 2)).toMatch(/2 sugestões/);
  });
  it("recusa sugestão fora da etapa de sugestões", () => {
    expect(suggestionBlock("VOTING_OPEN", 0)).not.toBeNull();
  });
});

describe("votos", () => {
  const ok = { status: "ACTIVE" as const };
  it("aceita voto (e troca) só com votação aberta", () => {
    expect(voteBlock("VOTING_OPEN", ok)).toBeNull();
    expect(voteBlock("SELECTED", ok)).not.toBeNull();
    expect(voteBlock("CLOSED", ok)).not.toBeNull();
    expect(voteBlock("SUGGESTIONS_OPEN", ok)).not.toBeNull();
  });
  it("recusa sugestão retirada ou de outra rodada", () => {
    expect(voteBlock("VOTING_OPEN", { status: "WITHDRAWN" })).not.toBeNull();
    expect(voteBlock("VOTING_OPEN", null)).not.toBeNull();
  });
});

describe("apuração", () => {
  it("vencedor único", () => {
    const t = tally(["a", "b"], [{ suggestionId: "a" }, { suggestionId: "a" }, { suggestionId: "b" }]);
    expect(t.winners).toEqual(["a"]);
    expect(t.counts.get("a")).toBe(2);
  });
  it("empate e ausência de votos", () => {
    expect(tally(["a", "b", "c"], [{ suggestionId: "a" }, { suggestionId: "b" }]).winners).toEqual(["a", "b"]);
    expect(tally(["a", "b"], []).winners).toEqual(["a", "b"]);
  });
  it("ignora voto em sugestão que não está na rodada", () => {
    expect(tally(["a"], [{ suggestionId: "x" }]).counts.get("a")).toBe(0);
  });
});

describe("notas no grupo", () => {
  it("não revela nota antes do registro de assistido", () => {
    expect(releasedRating(false, 9)).toEqual({ released: false, ratingHalfSteps: null });
    expect(releasedRating(true, 9)).toEqual({ released: true, ratingHalfSteps: 9 });
    expect(releasedRating(true, null)).toEqual({ released: true, ratingHalfSteps: null });
  });
});

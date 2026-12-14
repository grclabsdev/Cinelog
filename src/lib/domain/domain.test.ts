import { describe, expect, it } from "vitest";
import {
  CODE_ALPHABET,
  generateAccessCode,
  hashAccessCode,
  isWellFormedCode,
  normalizeCode,
  normalizeEmail,
  safeEqualHex,
} from "./access-code";
import { findNextEpisode, releasedProgress } from "./episodes";
import { fromHalfSteps, seriesAverage, toHalfSteps } from "./rating";

describe("rating (PRD §8.4, §24.4)", () => {
  it("salva 0 e 0,5 corretamente", () => {
    expect(toHalfSteps(0)).toBe(0);
    expect(toHalfSteps(0.5)).toBe(1);
    expect(toHalfSteps(5)).toBe(10);
  });
  it("rejeita negativos, acima de 5 e não múltiplos de 0,5", () => {
    expect(() => toHalfSteps(-0.5)).toThrow();
    expect(() => toHalfSteps(5.5)).toThrow();
    expect(() => toHalfSteps(3.3)).toThrow();
  });
  it("null permanece sem avaliação", () => {
    expect(toHalfSteps(null)).toBeNull();
    expect(fromHalfSteps(null)).toBeNull();
  });
  it("média da série ignora episódios sem nota e conta nota zero", () => {
    expect(seriesAverage([8, null, 0])).toEqual({ average: 2, count: 2 });
    expect(seriesAverage([null, null])).toEqual({ average: null, count: 0 });
  });
});

describe("access code (PRD §5.4)", () => {
  it("gera 8 caracteres do alfabeto sem ambíguos", () => {
    for (let i = 0; i < 200; i++) {
      const c = generateAccessCode();
      expect(isWellFormedCode(c)).toBe(true);
    }
    expect(CODE_ALPHABET).not.toMatch(/[01IO]/);
  });
  it("normaliza caixa e espaços; hash amarra ao e-mail", () => {
    const pepper = "x".repeat(32);
    const email = normalizeEmail("  Ana@Gmail.com ");
    expect(email).toBe("ana@gmail.com");
    const h = hashAccessCode("abcd 2345", email, pepper);
    expect(normalizeCode("abcd-2345")).toBe("ABCD2345");
    expect(safeEqualHex(h, hashAccessCode("ABCD2345", email, pepper))).toBe(true);
    expect(safeEqualHex(h, hashAccessCode("ABCD2345", "outro@gmail.com", pepper))).toBe(false);
  });
});

describe("próximo episódio (PRD §9.2, §24.5)", () => {
  const now = new Date("2026-06-01T12:00:00Z");
  const ep = (s: number, e: number, airDate: string | null) => ({ seasonNumber: s, episodeNumber: e, airDate });
  const eps = [ep(0, 1, "2020-01-01"), ep(1, 1, "2026-01-01"), ep(1, 2, "2026-01-08"), ep(1, 3, "2026-01-15"), ep(1, 4, "2026-12-01")];

  it("mostra o primeiro pendente, ignorando especiais", () => {
    expect(findNextEpisode(eps, new Set(), now)).toMatchObject({ kind: "available", episode: { seasonNumber: 1, episodeNumber: 1 } });
  });
  it("respeita lacunas", () => {
    expect(findNextEpisode(eps, new Set(["1x1", "1x3"]), now)).toMatchObject({ kind: "available", episode: { episodeNumber: 2 } });
  });
  it("episódio futuro não aparece como disponível", () => {
    expect(findNextEpisode(eps, new Set(["1x1", "1x2", "1x3"]), now)).toMatchObject({ kind: "waiting", episode: { episodeNumber: 4 } });
  });
  it("sem episódio seguinte conhecido", () => {
    expect(findNextEpisode(eps.slice(0, 4), new Set(["1x1", "1x2", "1x3"]), now)).toEqual({ kind: "none" });
  });
  it("progresso conta só lançados", () => {
    expect(releasedProgress(eps, new Set(["1x1"]), now)).toEqual({ released: 3, watched: 1 });
  });
});

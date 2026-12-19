import { describe, expect, it } from "vitest";
import { applyAvailability, filterRecs, rankCandidates } from "./recommendations";

const c = (key: string, genreIds: number[], extra: Partial<{ adult: boolean; voteAverage: number; fromSeed: string }> = {}) => ({
  key, genreIds, adult: false, voteAverage: 7, fromSeed: "movie:1", ...extra,
});
const ctx = {
  seeds: [{ key: "movie:1", title: "Drama Bom", genreIds: [18] }],
  excludedKeys: new Set<string>(),
  blockedGenres: new Set<number>(),
  includedGenres: new Set<number>(),
  genreNames: new Map([[18, "Drama"]]),
};

describe("recomendações (PRD §12, §24.6)", () => {
  it("exclui assistidos, lista de desejos, abandonadas e 'não tenho interesse' (todos via excludedKeys)", () => {
    const r = rankCandidates([c("movie:2", [18]), c("tv:3", [18])], { ...ctx, excludedKeys: new Set(["movie:2"]) });
    expect(r.map((x) => x.key)).toEqual(["tv:3"]);
  });
  it("exclui gêneros bloqueados e conteúdo adulto", () => {
    const r = rankCandidates([c("movie:2", [18, 27]), c("movie:4", [18], { adult: true }), c("movie:5", [18])], { ...ctx, blockedGenres: new Set([27]) });
    expect(r.map((x) => x.key)).toEqual(["movie:5"]);
  });
  it("prioriza gêneros bem avaliados e explica o motivo", () => {
    const r = rankCandidates([c("movie:2", [35]), c("movie:3", [18])], ctx);
    expect(r[0].key).toBe("movie:3");
    expect(r[0].reason).toContain("Drama Bom");
  });
  it("título recomendado por várias sementes sobe e não duplica", () => {
    const r = rankCandidates([c("movie:2", [35]), c("movie:3", [35]), c("movie:3", [35], { fromSeed: "movie:9" })], ctx);
    expect(r.map((x) => x.key)).toEqual(["movie:3", "movie:2"]);
  });
  it("candidato do discover por gênero explica pelo gênero, não por um título", () => {
    const r = rankCandidates([c("tv:7", [18], { fromSeed: "genre:18" })], { ...ctx, seeds: [] });
    expect(r[0].reason).toBe("Porque você gosta de drama");
  });
  it("OWN_PLATFORMS_ONLY não aceita disponibilidade desconhecida", () => {
    const items = [
      { key: "a", providers: null },
      { key: "b", providers: [{ id: 8, name: "Netflix" }] },
      { key: "c", providers: [{ id: 337, name: "Disney+" }] },
    ];
    expect(applyAvailability(items, "OWN_PLATFORMS_ONLY", new Set([8])).map((x) => x.key)).toEqual(["b"]);
    expect(applyAvailability(items, "ALLOW_OTHER_PLATFORMS", new Set([8])).map((x) => x.key)).toEqual(["a", "b", "c"]);
    expect(applyAvailability(items, "OWN_PLATFORMS_ONLY", new Set())).toEqual([]);
  });
});

describe("filterRecs", () => {
  const items = [
    { mediaType: "movie" as const, genreIds: [18], year: "1994" },
    { mediaType: "tv" as const, genreIds: [35, 18], year: "2021" },
    { mediaType: "movie" as const, genreIds: [35], year: null },
  ];
  it("sem filtro devolve tudo", () => expect(filterRecs(items, {})).toHaveLength(3));
  it("combina tipo, gênero e década", () => {
    expect(filterRecs(items, { tipo: "movie" })).toHaveLength(2);
    expect(filterRecs(items, { genero: 18 })).toHaveLength(2);
    expect(filterRecs(items, { decada: 1990 })).toEqual([items[0]]);
    expect(filterRecs(items, { tipo: "tv", genero: 35, decada: 2020 })).toEqual([items[1]]);
    expect(filterRecs(items, { decada: 2020, tipo: "movie" })).toEqual([]);
  });
});

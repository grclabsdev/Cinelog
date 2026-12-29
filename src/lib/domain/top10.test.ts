import { describe, expect, it } from "vitest";
import { authorizedPersonal, hashShareToken, isShareActive, localYear, newShareToken, rankYear, yearReview } from "./top10";

const d = (iso: string) => new Date(iso);
const SP = "America/Sao_Paulo";

describe("localYear", () => {
  it("usa o fuso do perfil, não UTC", () => {
    expect(localYear(d("2025-01-01T02:00:00Z"), SP)).toBe(2024); // 23h de 31/12 em SP
    expect(localYear(d("2025-01-01T02:00:00Z"), "UTC")).toBe(2025);
  });
});

describe("rankYear", () => {
  it("filme sem nota ou de outro ano fica de fora; aceita menos de 10", () => {
    const r = rankYear(
      [
        { key: "m1", title: "A", ratingHalfSteps: 8, watchedAt: d("2025-06-01T12:00:00Z") },
        { key: "m2", title: "B", ratingHalfSteps: null, watchedAt: d("2025-06-01T12:00:00Z") },
        { key: "m3", title: "C", ratingHalfSteps: 10, watchedAt: d("2025-01-01T02:00:00Z") }, // 2024 em SP
      ],
      [],
      2025,
      SP,
    );
    expect(r.map((e) => e.key)).toEqual(["m1"]);
  });

  it("série usa só episódios avaliados no ano e conta quantos", () => {
    const ep = (h: number | null, iso: string) => ({ key: "s1", title: "Série", ratingHalfSteps: h, watchedAt: d(iso) });
    const [s] = rankYear([], [ep(10, "2025-03-01T12:00:00Z"), ep(6, "2025-04-01T12:00:00Z"), ep(null, "2025-05-01T12:00:00Z"), ep(0, "2024-05-01T12:00:00Z")], 2025, SP);
    expect(s).toMatchObject({ average: 4, count: 2 });
  });

  it("desempate: média, quantidade, último registro, título", () => {
    const m = (key: string, title: string, h: number, iso: string) => ({ key, title, ratingHalfSteps: h, watchedAt: d(iso) });
    const r = rankYear(
      [m("a", "Zeta", 8, "2025-02-01T12:00:00Z"), m("b", "Alfa", 8, "2025-02-01T12:00:00Z"), m("c", "Beta", 8, "2025-03-01T12:00:00Z"), m("d", "Top", 10, "2025-01-05T12:00:00Z")],
      [
        { key: "s", title: "Série", ratingHalfSteps: 8, watchedAt: d("2025-01-01T12:00:00Z") },
        { key: "s", title: "Série", ratingHalfSteps: 8, watchedAt: d("2025-01-02T12:00:00Z") },
      ],
      2025,
      SP,
    );
    expect(r.map((e) => e.key)).toEqual(["d", "s", "c", "b", "a"]);
  });

  it("limita a 10", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ key: `m${i}`, title: `T${i}`, ratingHalfSteps: i % 11, watchedAt: d("2025-06-01T12:00:00Z") }));
    expect(rankYear(many, [], 2025, SP)).toHaveLength(10);
  });
});

describe("compartilhamento", () => {
  it("token tem ≥128 bits e o hash não é o token", () => {
    const t = newShareToken();
    expect(Buffer.from(t, "base64url").length * 8).toBeGreaterThanOrEqual(128);
    expect(hashShareToken(t)).not.toBe(t);
    expect(hashShareToken(t)).toBe(hashShareToken(t));
  });

  it("link revogado ou expirado deixa de funcionar", () => {
    const now = d("2025-06-01T00:00:00Z");
    expect(isShareActive({ revokedAt: null, expiresAt: null }, now)).toBe(true);
    expect(isShareActive({ revokedAt: now, expiresAt: null }, now)).toBe(false);
    expect(isShareActive({ revokedAt: null, expiresAt: d("2025-05-31T23:59:59Z") }, now)).toBe(false);
  });

  it("sem opção marcada, nota e comentário não saem", () => {
    const p = { ratingHalfSteps: 9, review: "segredo" };
    expect(authorizedPersonal({ includeRating: false, includeReview: false }, p)).toEqual({ ratingHalfSteps: null, review: null });
    expect(authorizedPersonal({ includeRating: true, includeReview: false }, p)).toEqual({ ratingHalfSteps: 9, review: null });
    expect(authorizedPersonal({ includeRating: false, includeReview: true }, p)).toEqual({ ratingHalfSteps: null, review: "segredo" });
  });
});

describe("yearReview", () => {
  const w = (key: string, h: number | null, iso: string, genres: string[] = [], minutes: number | null = 60) => ({ key, title: key, ratingHalfSteps: h, watchedAt: d(iso), genres, minutes });
  it("conta séries distintas e soma as horas, separando o que não tem duração", () => {
    const r = yearReview(
      {
        movies: [w("m1", 10, "2025-03-01T12:00:00Z", [], 120), w("m2", 10, "2024-03-01T12:00:00Z", [], 500)],
        episodes: [w("s1", 6, "2025-05-01T12:00:00Z", [], 45), w("s1", 8, "2025-05-02T12:00:00Z", [], 50), w("s2", 9, "2025-05-02T12:00:00Z", [], null), w("s3", 10, "2024-05-02T12:00:00Z")],
        completedSeriesAt: [],
      },
      2025,
      SP,
    );
    expect(r).toMatchObject({ seriesWatched: ["s1", "s2"], minutesWatched: 215, withoutDuration: 1 });
    expect(r.topSeries?.key).toBe("s2"); // a melhor série, mesmo com um filme de nota maior
  });
  it("conta só o ano local e calcula média, gênero e destaque", () => {
    const r = yearReview(
      {
        movies: [w("m1", 10, "2025-03-01T12:00:00Z", ["Drama"]), w("m2", null, "2025-04-01T12:00:00Z", ["Comédia"]), w("m3", 2, "2025-01-01T02:00:00Z", ["Terror"])],
        episodes: [w("s1", 6, "2025-05-01T12:00:00Z", ["Comédia"]), w("s1", 4, "2025-05-02T12:00:00Z", ["Comédia"])],
        completedSeriesAt: [d("2025-06-01T12:00:00Z"), d("2024-06-01T12:00:00Z")],
      },
      2025,
      SP,
    );
    expect(r).toMatchObject({ moviesWatched: 2, episodesWatched: 2, seriesCompleted: 1, topGenre: "Comédia", averageRating: 10 / 3 });
    expect(r.topSeries?.key).toBe("s1");
  });
  it("ano vazio", () => {
    expect(yearReview({ movies: [], episodes: [], completedSeriesAt: [] }, 2025, SP)).toMatchObject({ topSeries: null, seriesWatched: [], minutesWatched: 0, topGenre: null, averageRating: null });
  });
});

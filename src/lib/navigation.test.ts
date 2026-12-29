import { describe, expect, it } from "vitest";
import { parentPath, rubberBand } from "./navigation";

describe("parentPath", () => {
  it("sobe um nível no Clube e no admin; o resto vai para a raiz", () => {
    expect(parentPath("/app/clube/abc", "/app")).toBe("/app/clube");
    expect(parentPath("/app/clube/convite/tok", "/app")).toBe("/app/clube");
    expect(parentPath("/app/clube", "/app")).toBe("/app");
    expect(parentPath("/app/titulo/movie/1", "/app")).toBe("/app");
    expect(parentPath("/app/titulo/tv/1396/1/3", "/app")).toBe("/app/titulo/tv/1396");
    expect(parentPath("/app/titulo/tv/1396", "/app")).toBe("/app");
    expect(parentPath("/admin/usuarios", "/app")).toBe("/admin");
    expect(parentPath("/admin", "/app")).toBe("/app");
    expect(parentPath("/entrar", "/")).toBe("/");
  });
});

describe("rubberBand", () => {
  it("fica em 0 para cima, cresce resistindo e nunca passa do limite", () => {
    expect(rubberBand(-30, 200)).toBe(0);
    expect(rubberBand(0, 200)).toBe(0);
    const [a, b, c] = [50, 100, 5000].map((d) => rubberBand(d, 200));
    expect(a).toBeLessThan(50);
    expect(b - a).toBeLessThan(a);
    expect(c).toBeGreaterThan(b);
    expect(c).toBeLessThan(200);
  });
});

import { describe, expect, it } from "vitest";
import { parentPath } from "./navigation";

describe("parentPath", () => {
  it("sobe um nível no Clube e no admin; o resto vai para a raiz", () => {
    expect(parentPath("/app/clube/abc", "/app")).toBe("/app/clube");
    expect(parentPath("/app/clube/convite/tok", "/app")).toBe("/app/clube");
    expect(parentPath("/app/clube", "/app")).toBe("/app");
    expect(parentPath("/app/titulo/movie/1", "/app")).toBe("/app");
    expect(parentPath("/admin/usuarios", "/app")).toBe("/admin");
    expect(parentPath("/admin", "/app")).toBe("/app");
    expect(parentPath("/entrar", "/")).toBe("/");
  });
});

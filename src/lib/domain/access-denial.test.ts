import { expect, test } from "vitest";
import { accessDenial } from "./access-denial";

test("cada situação do pedido leva ao aviso certo", () => {
  expect(accessDenial("PENDING")).toBe("access_pending");
  expect(accessDenial("EXPIRED")).toBe("access_expired");
  for (const s of ["REJECTED", "REVOKED", undefined]) expect(accessDenial(s)).toBe("access_not_granted");
});

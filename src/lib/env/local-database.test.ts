import { expect, test } from "vitest";
import { isLocalDatabase } from "./local-database";

test("só o banco desta máquina conta como local", () => {
  expect(isLocalDatabase("postgresql://u:p@localhost:5433/cinelog")).toBe(true);
  expect(isLocalDatabase("postgresql://u:p@127.0.0.1:5433/cinelog")).toBe(true);
  expect(isLocalDatabase("postgresql://localhost:p@ep-x.neon.tech/cinelog")).toBe(false);
  expect(isLocalDatabase("postgresql://u:p@localhost.exemplo.com/cinelog")).toBe(false);
  expect(isLocalDatabase("inválida")).toBe(false);
  expect(isLocalDatabase(undefined)).toBe(false);
});

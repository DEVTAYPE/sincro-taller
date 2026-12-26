import { describe, expect, it } from "vitest";
import { readConfig } from "./config.ts";

const REQUIRED_VARIABLES = { DATABASE_URL: "postgresql://nadie@localhost/ninguna", SESSION_SECRET: "solo-para-pruebas" };

describe("COOKIE_SECURE", () => {
  it.each([
    { value: "true", secure: true },
    { value: "false", secure: false },
    { value: undefined, secure: false },
  ])("con $value: segura es $secure", ({ value, secure }) => {
    expect(readConfig({ ...REQUIRED_VARIABLES, COOKIE_SECURE: value }).cookie.secure).toBe(secure);
  });

  // Un "TRUE" o un "1" tomado como false dejaría la cookie sin proteger y sin aviso.
  it("con otro valor: no arranca y dice cuál es la variable", () => {
    expect(() => readConfig({ ...REQUIRED_VARIABLES, COOKIE_SECURE: "TRUE" })).toThrow("COOKIE_SECURE debe ser true o false");
  });
});

import { describe, expect, it } from "vitest";
import { leerConfiguracion } from "./configuracion.ts";

const OBLIGATORIAS = { DATABASE_URL: "postgresql://nadie@localhost/ninguna", SESSION_SECRET: "solo-para-pruebas" };

describe("COOKIE_SECURE", () => {
  it.each([
    { valor: "true", segura: true },
    { valor: "false", segura: false },
    { valor: undefined, segura: false },
  ])("con $valor: segura es $segura", ({ valor, segura }) => {
    expect(leerConfiguracion({ ...OBLIGATORIAS, COOKIE_SECURE: valor }).cookie.segura).toBe(segura);
  });

  // Un "TRUE" o un "1" tomado como false dejaría la cookie sin proteger y sin aviso.
  it("con otro valor: no arranca y dice cuál es la variable", () => {
    expect(() => leerConfiguracion({ ...OBLIGATORIAS, COOKIE_SECURE: "TRUE" })).toThrow("COOKIE_SECURE debe ser true o false");
  });
});

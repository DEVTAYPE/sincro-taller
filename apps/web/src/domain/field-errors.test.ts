import { expect, test } from "vitest";
import { toFieldErrors } from "./field-errors";

test("deja el primer mensaje de cada campo, como la API", () => {
  const issues = [
    { path: ["email"], message: "Primero" },
    { path: ["email"], message: "Segundo" },
    { path: ["measurements", "bust"], message: "Medida" },
  ];
  expect(toFieldErrors({ issues })).toEqual({ email: "Primero", "measurements.bust": "Medida" });
});

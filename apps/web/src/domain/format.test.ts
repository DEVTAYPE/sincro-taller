import { afterEach, describe, expect, test, vi } from "vitest";
import { formatCents, formatDate } from "./format";

afterEach(() => {
  vi.unstubAllEnvs();
});

// El espacio entre «S/» y la cifra es duro (\u00a0): el importe no se parte en dos líneas.
test.each([
  [25000, "S/\u00a0250.00"],
  [0, "S/\u00a00.00"],
  [1999, "S/\u00a019.99"],
  [99_999_999, "S/\u00a0999,999.99"],
])("%i céntimos se muestran como «%s»", (cents, text) => {
  expect(formatCents(cents)).toBe(text);
});

describe("formatDate", () => {
  // El día local de esa medianoche UTC demuestra que la zona horaria sí cambió.
  test.each([
    ["America/Lima", 24],
    ["Pacific/Kiritimati", 25],
  ])("en %s la fecha sigue siendo la guardada", (zone, localDay) => {
    vi.stubEnv("TZ", zone);

    expect(new Date("2026-12-25").getDate()).toBe(localDay);
    expect(formatDate("2026-12-25")).toBe("25 dic. 2026");
  });
});

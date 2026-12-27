import { describe, expect, it } from "vitest";
import { centsToSoles, solesToCents } from "./money.ts";

describe("solesToCents", () => {
  it.each([
    { soles: "350", cents: 35000 },
    { soles: "350.5", cents: 35050 },
    { soles: "350.50", cents: 35050 },
    { soles: "0.05", cents: 5 },
    { soles: "0", cents: 0 },
    { soles: "007.5", cents: 750 },
    { soles: "999999.99", cents: 99_999_999 },
    // 19.99 * 100 da 1998.9999999999998.
    { soles: "19.99", cents: 1999 },
  ])("$soles soles son $cents céntimos", ({ soles, cents }) => {
    expect(solesToCents(soles)).toBe(cents);
  });

  it("convierte sin error todos los importes hasta 1000 soles", () => {
    const wrong: string[] = [];
    for (let cents = 0; cents <= 100_000; cents += 1) {
      const soles = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
      if (solesToCents(soles) !== cents) wrong.push(soles);
    }

    expect(wrong).toEqual([]);
  });
});

describe("centsToSoles", () => {
  it.each([
    { cents: 35050, soles: "350.50" },
    { cents: 35000, soles: "350.00" },
    { cents: 5, soles: "0.05" },
    { cents: 0, soles: "0.00" },
    { cents: 99_999_999, soles: "999999.99" },
  ])("$cents céntimos son $soles soles", ({ cents, soles }) => {
    expect(centsToSoles(cents)).toBe(soles);
  });

  // Editar un pedido sin tocar sus importes no debe cambiarlos.
  it("solesToCents devuelve el mismo importe, en todos los que hay hasta 1000 soles", () => {
    const wrong: number[] = [];
    for (let cents = 0; cents <= 100_000; cents += 1) {
      if (solesToCents(centsToSoles(cents)) !== cents) wrong.push(cents);
    }

    expect(wrong).toEqual([]);
  });
});

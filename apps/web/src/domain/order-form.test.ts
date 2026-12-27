import { orderSchema } from "@sincro/schemas";
import { describe, expect, test } from "vitest";
import { toFieldErrors } from "./field-errors";
import { readBalanceCents, readOrderForm } from "./order-form";

function buildFormData(changes: Record<string, string> = {}): FormData {
  const fields = {
    customerName: "Lucía Fernández",
    customerPhone: "900000004",
    garment: "Vestido de novia",
    dueDate: "2026-12-25",
    "measurements.bust": "88",
    "measurements.waist": "",
    total: "350.5",
    deposit: "100",
    notes: "",
    ...changes,
  };
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return formData;
}

describe("readOrderForm", () => {
  test("arma lo que valida el esquema: medidas como números e importes como texto", () => {
    const formData = buildFormData({ "measurements.waist": "68.5" });

    expect(orderSchema.parse(readOrderForm(formData))).toEqual({
      customerName: "Lucía Fernández",
      customerPhone: "900000004",
      garment: "Vestido de novia",
      dueDate: "2026-12-25",
      measurements: { bust: 88, waist: 68.5 },
      total: "350.5",
      deposit: "100",
      notes: null,
    });
  });

  test("omite las medidas vacías", () => {
    expect(readOrderForm(buildFormData()).measurements).toEqual({ bust: 88 });
    expect(readOrderForm(buildFormData({ "measurements.bust": "" })).measurements).toEqual({});
  });

  test.each(["abc", "68,5", "301", "0"])("con «%s» en una medida, el esquema avisa en ella y no se descarta", (text) => {
    const { error } = orderSchema.safeParse(readOrderForm(buildFormData({ "measurements.bust": text })));

    expect(error && toFieldErrors(error)).toEqual({ "measurements.bust": "Ingresa una medida entre 1 y 300 cm" });
  });
});

describe("readBalanceCents", () => {
  const read = (total: string, deposit: string) => readBalanceCents(buildFormData({ total, deposit }));

  test.each([
    ["350", "100", 25000],
    ["350", "100.50", 24950],
    [" 350 ", "0", 35000],
    ["100", "100", 0],
  ])("total «%s» y adelanto «%s»: %i céntimos", (total, deposit, balanceCents) => {
    expect(read(total, deposit)).toBe(balanceCents);
  });

  test.each([
    ["falta el total", "", "100"],
    ["falta el adelanto", "350", ""],
    ["el total es inválido", "12.345", "0"],
    ["el adelanto es inválido", "350", "cien"],
    ["el adelanto supera el total", "100", "200"],
  ])("no hay saldo si %s", (_case, total, deposit) => {
    expect(read(total, deposit)).toBeNull();
  });
});

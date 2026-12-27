import { MEASUREMENTS } from "@sincro/schemas";
import { expect, test } from "vitest";
import { MEASUREMENT_LABELS } from "./measurements";

test("cada medida tiene su texto en español", () => {
  expect(MEASUREMENTS.map((name) => MEASUREMENT_LABELS[name])).toEqual([
    "Busto",
    "Cintura",
    "Cadera",
    "Largo",
    "Cuello",
    "Pecho",
    "Hombro",
    "Manga",
    "Tiro",
  ]);
});

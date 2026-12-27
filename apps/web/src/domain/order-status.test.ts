import { ORDER_STATUSES } from "@sincro/schemas";
import { expect, test } from "vitest";
import { STATUS_LABELS } from "./order-status";

test("cada estado tiene su texto en español", () => {
  expect(ORDER_STATUSES.map((status) => STATUS_LABELS[status])).toEqual([
    "Pendiente",
    "En corte",
    "En prueba",
    "Listo",
    "Entregado",
  ]);
});

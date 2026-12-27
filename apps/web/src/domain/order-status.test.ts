import { ORDER_STATUSES } from "@sincro/schemas";
import { describe, expect, test } from "vitest";
import { buildOrder } from "../testing/build-order";
import { describeStatusFailure, nextStatus, STATUS_LABELS } from "./order-status";

test("cada estado tiene su texto en español", () => {
  expect(ORDER_STATUSES.map((status) => STATUS_LABELS[status])).toEqual([
    "Pendiente",
    "En corte",
    "En prueba",
    "Listo",
    "Entregado",
  ]);
});

test("cada estado avanza al siguiente, y el último a ninguno", () => {
  expect(ORDER_STATUSES.map(nextStatus)).toEqual(["CUTTING", "FITTING", "READY", "DELIVERED", undefined]);
});

// El cambio que falló iba de «Pendiente» a «En corte».
describe("describeStatusFailure", () => {
  const failure = { target: "CUTTING", isConflict: false, message: "Ocurrió un error." } as const;
  const conflict = { ...failure, isConflict: true };
  const pending = buildOrder({ status: "PENDING" });

  test("si el pedido sigue en el estado anterior, dice qué no se pudo hacer y por qué", () => {
    expect(describeStatusFailure(pending, failure)).toBe("No pudimos pasar el pedido de Lucía Fernández a En corte. Ocurrió un error.");
  });

  test.each(["CUTTING", "FITTING", "DELIVERED"] as const)("si el pedido aparece en %s, el cambio se guardó y no hay nada que avisar", (status) => {
    expect(describeStatusFailure(buildOrder({ status }), failure)).toBeNull();
  });

  test.each([
    ["CUTTING", "En corte"],
    ["FITTING", "En prueba"],
    ["DELIVERED", "Entregado"],
  ] as const)("si ya había cambiado a %s, dice su estado actual", (status, label) => {
    expect(describeStatusFailure(buildOrder({ status }), conflict)).toBe(
      `El pedido de Lucía Fernández ya había cambiado. Su estado actual es ${label}`,
    );
  });

  test("si ya había cambiado, pero se ve el estado anterior, dice que no se pudo consultar", () => {
    expect(describeStatusFailure(pending, conflict)).toBe(
      "El pedido de Lucía Fernández ya había cambiado, pero no pudimos consultar su estado actual. Inténtalo de nuevo",
    );
  });
});

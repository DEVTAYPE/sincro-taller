import type { OrderListResponse, OrderQuery } from "@sincro/schemas";
import { describe, expect, test } from "vitest";
import { buildOrder } from "../testing/build-order";
import { withOrderStatus } from "./order-list-update";

const order = buildOrder({ status: "PENDING" });
const other = buildOrder({ customerName: "Marta Quispe", status: "PENDING" });
const list: OrderListResponse = { orders: [order, other], total: 12, page: 1, totalPages: 2 };
const change = { id: order.id, status: "CUTTING" } as const;

describe("withOrderStatus", () => {
  test("sin filtro de estado, el pedido cambia en su lugar", () => {
    expect(withOrderStatus(list, undefined, change)).toEqual({ ...list, orders: [{ ...order, status: "CUTTING" }, other] });
  });

  test("filtrado por el estado anterior, el pedido sale de la lista y del total", () => {
    expect(withOrderStatus(list, "PENDING", change)).toEqual({ ...list, orders: [other], total: 11 });
  });

  // No se sabe en qué posición ni en qué página entraría.
  test.each<[string, OrderQuery["status"]]>([
    ["sin filtro", undefined],
    ["filtrada por el estado nuevo", "CUTTING"],
  ])("una lista %s que no tiene el pedido queda igual", (_case, filter) => {
    const without = { ...list, orders: [other] };
    expect(withOrderStatus(without, filter, change)).toBe(without);
  });

  test("no modifica la lista que recibe: es la copia a la que se vuelve si el cambio falla", () => {
    const before = structuredClone(list);
    withOrderStatus(list, undefined, change);
    withOrderStatus(list, "PENDING", change);
    expect(list).toEqual(before);
  });
});

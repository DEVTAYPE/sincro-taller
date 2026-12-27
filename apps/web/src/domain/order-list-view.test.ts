import type { OrderListResponse, OrderQuery } from "@sincro/schemas";
import { describe, expect, test } from "vitest";
import { buildOrder } from "../testing/build-order";
import { getOrderListView } from "./order-list-view";

const ALL: OrderQuery = { status: undefined, q: "", page: 1 };
const withOrders: OrderListResponse = { orders: [buildOrder()], total: 1, page: 1, totalPages: 1 };
const withoutOrders: OrderListResponse = { orders: [], total: 0, page: 1, totalPages: 0 };

// Una consulta terminada sin fallos: cada prueba cambia lo que le importa.
const settled = { query: ALL, error: null, data: withOrders, isPlaceholderData: false };

describe("getOrderListView", () => {
  test("si la consulta falló muestra el error, aunque haya datos anteriores", () => {
    const error = new Error("Sin conexión");
    expect(getOrderListView({ ...settled, error, data: undefined })).toEqual({ kind: "error", message: "Sin conexión" });
    expect(getOrderListView({ ...settled, error })).toEqual({ kind: "error", message: "Sin conexión" });
  });

  test("sin datos todavía muestra la carga", () => {
    expect(getOrderListView({ ...settled, data: undefined })).toEqual({ kind: "loading" });
  });

  test("una lista vacía de otros filtros no dice nada de los actuales: muestra la carga", () => {
    expect(getOrderListView({ ...settled, data: withoutOrders, isPlaceholderData: true })).toEqual({ kind: "loading" });
  });

  test("con pedidos muestra la lista, también la anterior mientras llega la nueva", () => {
    expect(getOrderListView(settled)).toEqual({ kind: "list", result: withOrders });
    expect(getOrderListView({ ...settled, isPlaceholderData: true })).toEqual({ kind: "list", result: withOrders });
  });

  test("sin pedidos en la página, pero sí en otras, la página está fuera de rango", () => {
    const data = { orders: [], total: 12, page: 9, totalPages: 2 };
    expect(getOrderListView({ ...settled, query: { ...ALL, status: "READY", page: 9 }, data })).toEqual({ kind: "out-of-range" });
  });

  test.each<[string, OrderQuery]>([
    ["estado", { ...ALL, status: "READY" }],
    ["búsqueda", { ...ALL, q: "zzz" }],
    ["estado y búsqueda", { ...ALL, status: "READY", q: "zzz" }],
  ])("sin pedidos y con %s, ninguno coincide con los filtros", (_case, query) => {
    expect(getOrderListView({ ...settled, query, data: withoutOrders })).toEqual({ kind: "no-matches" });
  });

  // Sin ningún pedido, la página 5 no está fuera de rango: no hay una primera a la que volver.
  test("sin pedidos ni filtros, el taller aún no tiene pedidos", () => {
    expect(getOrderListView({ ...settled, data: withoutOrders })).toEqual({ kind: "empty" });
    expect(getOrderListView({ ...settled, query: { ...ALL, page: 5 }, data: withoutOrders })).toEqual({ kind: "empty" });
  });
});

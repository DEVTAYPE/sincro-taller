import type { OrderListResponse, OrderQuery } from "@sincro/schemas";

export type OrderListView =
  | { kind: "error"; message: string }
  | { kind: "loading" }
  | { kind: "list"; result: OrderListResponse }
  | { kind: "out-of-range" }
  | { kind: "no-matches" }
  | { kind: "empty" };

interface OrderListState {
  query: OrderQuery;
  error: Error | null;
  data: OrderListResponse | undefined;
  // Los datos son de los filtros anteriores: los nuevos aún no llegan.
  isPlaceholderData: boolean;
}

// Decide qué muestra el listado. El orden de las condiciones importa.
export function getOrderListView({ query, error, data, isPlaceholderData }: OrderListState): OrderListView {
  if (error) return { kind: "error", message: error.message };
  // Una lista vacía de otros filtros no dice nada de los actuales: al quitar unos filtros sin
  // resultados se leería «Aún no hay pedidos».
  if (!data || (isPlaceholderData && data.orders.length === 0)) return { kind: "loading" };
  if (data.orders.length > 0) return { kind: "list", result: data };
  if (data.total > 0) return { kind: "out-of-range" };
  if (query.status || query.q) return { kind: "no-matches" };
  return { kind: "empty" };
}

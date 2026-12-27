import type { OrderListResponse, OrderStatus } from "@sincro/schemas";

interface StatusChange {
  id: string;
  status: OrderStatus;
}

// Un listado guardado, con el estado nuevo de un pedido. "filter" es el estado por el que está filtrado.
export function withOrderStatus(list: OrderListResponse, filter: OrderStatus | undefined, { id, status }: StatusChange): OrderListResponse {
  // Si el estado nuevo es el del filtro, el pedido debería entrar, pero no se sabe en qué posición.
  if (!list.orders.some((order) => order.id === id)) return list;
  if (filter && filter !== status) {
    return { ...list, orders: list.orders.filter((order) => order.id !== id), total: list.total - 1 };
  }
  // El orden es por fecha: cambiar de estado no mueve el pedido.
  return { ...list, orders: list.orders.map((order) => (order.id === id ? { ...order, status } : order)) };
}

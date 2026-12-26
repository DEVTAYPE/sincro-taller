import { ORDER_STATUSES, type OrderStatus } from "@sincro/schemas";

// Solo se avanza al siguiente: cada estado tiene un único origen posible, y PENDING, ninguno.
export function previousStatus(status: OrderStatus): OrderStatus | undefined {
  return ORDER_STATUSES[ORDER_STATUSES.indexOf(status) - 1];
}

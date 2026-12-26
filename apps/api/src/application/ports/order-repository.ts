import type { OrderStatus } from "@sincro/schemas";
import type { Order, OrderDetails } from "../../domain/order.ts";

export interface OrderKey {
  userId: string;
  id: string;
}

export interface OrderFilter {
  userId: string;
  status?: OrderStatus | undefined; // Sin estado, todos.
  q: string;
  skip: number;
  take: number;
}

// Todos los métodos exigen el taller: un pedido ajeno se comporta como uno inexistente.
export interface OrderRepository {
  // "total" cuenta todos los que cumplen el filtro, no solo los de la página.
  list: (filter: OrderFilter) => Promise<{ orders: Order[]; total: number }>;
  findById: (key: OrderKey) => Promise<Order | null>;
  create: (input: { userId: string; trackingToken: string; details: OrderDetails }) => Promise<Order>;
  update: (input: OrderKey & { details: OrderDetails }) => Promise<Order | null>;
  // Dice si había un pedido que eliminar.
  delete: (key: OrderKey) => Promise<boolean>;
}

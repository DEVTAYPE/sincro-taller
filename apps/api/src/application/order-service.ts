import { solesToCents, type OrderInput, type OrderListResponse, type OrderQuery, type OrderResponse } from "@sincro/schemas";
import { OrderNotFoundError } from "../domain/errors.ts";
import { calculateBalance, type Order, type OrderDetails } from "../domain/order.ts";
import { generateTrackingToken } from "../domain/tracking-token.ts";
import type { OrderKey, OrderRepository } from "./ports/order-repository.ts";

export interface OrderService {
  list: (input: { userId: string; query: OrderQuery }) => Promise<OrderListResponse>;
  get: (key: OrderKey) => Promise<OrderResponse>;
  create: (input: { userId: string; order: OrderInput }) => Promise<OrderResponse>;
  update: (input: OrderKey & { order: OrderInput }) => Promise<OrderResponse>;
  delete: (key: OrderKey) => Promise<void>;
}

const PAGE_SIZE = 10;

function toDetails({ total, deposit, ...fields }: OrderInput): OrderDetails {
  return { ...fields, totalCents: solesToCents(total), depositCents: solesToCents(deposit) };
}

// Copia campo por campo: un dato nuevo del pedido no sale del servicio sin decidirlo aquí.
function toOrderResponse(order: Order): OrderResponse {
  return {
    id: order.id,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    garment: order.garment,
    measurements: order.measurements,
    dueDate: order.dueDate,
    totalCents: order.totalCents,
    depositCents: order.depositCents,
    balanceCents: calculateBalance(order),
    status: order.status,
    trackingToken: order.trackingToken,
    notes: order.notes,
  };
}

export function createOrderService({ orders }: { orders: OrderRepository }): OrderService {
  return {
    list: async ({ userId, query: { status, q, page } }) => {
      const result = await orders.list({ userId, status, q, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });
      return {
        orders: result.orders.map(toOrderResponse),
        total: result.total,
        page,
        totalPages: Math.ceil(result.total / PAGE_SIZE),
      };
    },
    get: async (key) => {
      const order = await orders.findById(key);
      if (!order) throw new OrderNotFoundError();
      return toOrderResponse(order);
    },
    create: async ({ userId, order }) =>
      toOrderResponse(await orders.create({ userId, trackingToken: generateTrackingToken(), details: toDetails(order) })),
    update: async ({ userId, id, order }) => {
      const updated = await orders.update({ userId, id, details: toDetails(order) });
      if (!updated) throw new OrderNotFoundError();
      return toOrderResponse(updated);
    },
    delete: async (key) => {
      if (!(await orders.delete(key))) throw new OrderNotFoundError();
    },
  };
}

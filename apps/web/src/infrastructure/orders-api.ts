import {
  orderListResponseSchema,
  orderResponseSchema,
  type OrderInput,
  type OrderListResponse,
  type OrderQuery,
  type OrderResponse,
} from "@sincro/schemas";
import { toSearchParams } from "../domain/order-query";
import { request } from "./api-client";

export function searchOrders(query: OrderQuery, signal: AbortSignal): Promise<OrderListResponse> {
  return request(orderListResponseSchema, `/api/orders?${toSearchParams(query)}`, { signal });
}

// El id sale de la dirección del navegador: sin codificarlo, «a/b» pediría otra ruta de la API.
const orderPath = (id: string) => `/api/orders/${encodeURIComponent(id)}`;

export function fetchOrder(id: string, signal: AbortSignal): Promise<OrderResponse> {
  return request(orderResponseSchema, orderPath(id), { signal });
}

export function createOrder(order: OrderInput): Promise<OrderResponse> {
  return request(orderResponseSchema, "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
}

export function updateOrder(id: string, order: OrderInput): Promise<OrderResponse> {
  return request(orderResponseSchema, orderPath(id), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
}

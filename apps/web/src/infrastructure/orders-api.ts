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

export function createOrder(order: OrderInput): Promise<OrderResponse> {
  return request(orderResponseSchema, "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
}

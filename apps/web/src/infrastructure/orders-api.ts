import { orderListResponseSchema, type OrderListResponse, type OrderQuery } from "@sincro/schemas";
import { toSearchParams } from "../domain/order-query";
import { request } from "./api-client";

export function searchOrders(query: OrderQuery, signal: AbortSignal): Promise<OrderListResponse> {
  return request(orderListResponseSchema, `/api/orders?${toSearchParams(query)}`, { signal });
}

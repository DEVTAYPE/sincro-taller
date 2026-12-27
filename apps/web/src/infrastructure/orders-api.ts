import {
  orderListResponseSchema,
  orderResponseSchema,
  trackingResponseSchema,
  type OrderInput,
  type OrderListResponse,
  type OrderQuery,
  type OrderResponse,
  type OrderStatus,
  type TrackingResponse,
} from "@sincro/schemas";
import { toSearchParams } from "../domain/order-query";
import { request, send } from "./api-client";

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

export async function deleteOrder(id: string): Promise<void> {
  await send(orderPath(id), { method: "DELETE" });
}

// "status" es el estado de destino: repetir la petición no salta un estado.
export function advanceStatus(id: string, status: OrderStatus, options: { simulateFailure: boolean }): Promise<OrderResponse> {
  const headers = new Headers({ "Content-Type": "application/json" });
  // La API solo lo atiende si tiene permitido el fallo simulado.
  if (options.simulateFailure) headers.set("X-Simulate-Failure", "1");
  return request(orderResponseSchema, `${orderPath(id)}/status`, { method: "PATCH", headers, body: JSON.stringify({ status }) });
}

// Aquí y no en su propio archivo: en la API también lo atiende el controlador de pedidos. El token sale de la
// dirección, como el id en orderPath.
export function fetchTracking(token: string, signal: AbortSignal): Promise<TrackingResponse> {
  return request(trackingResponseSchema, `/api/tracking/${encodeURIComponent(token)}`, { signal });
}

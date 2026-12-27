import type { OrderResponse } from "@sincro/schemas";

// Un pedido completo: cada prueba escribe solo los datos que le importan.
export function buildOrder(fields: Partial<OrderResponse> = {}): OrderResponse {
  return {
    id: crypto.randomUUID(),
    customerName: "Lucía Fernández",
    customerPhone: "900000004",
    garment: "Vestido de novia",
    measurements: { bust: 88, waist: 68.5 },
    dueDate: "2026-12-25",
    totalCents: 35000,
    depositCents: 10000,
    balanceCents: 25000,
    status: "PENDING",
    trackingToken: "token-de-prueba",
    notes: "Traerá los zapatos a la primera prueba.",
    ...fields,
  };
}

// «Cliente 1», «Cliente 2»…: para llenar varias páginas.
export function buildOrders(count: number, fields: Partial<OrderResponse> = {}): OrderResponse[] {
  return Array.from({ length: count }, (_, index) => buildOrder({ customerName: `Cliente ${index + 1}`, ...fields }));
}

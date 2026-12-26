import type { Measurements, OrderStatus } from "@sincro/schemas";

// Lo que el taller escribe de un pedido, con los importes ya en céntimos.
export interface OrderDetails {
  customerName: string;
  customerPhone: string;
  garment: string;
  measurements: Measurements;
  dueDate: string; // YYYY-MM-DD, sin hora ni zona horaria.
  totalCents: number;
  depositCents: number;
  notes: string | null;
}

export interface Order extends OrderDetails {
  id: string;
  status: OrderStatus;
  trackingToken: string;
}

// El saldo se calcula y no se guarda: así no puede contradecir al total ni al adelanto.
export function calculateBalance({ totalCents, depositCents }: Pick<Order, "totalCents" | "depositCents">): number {
  return totalCents - depositCents;
}

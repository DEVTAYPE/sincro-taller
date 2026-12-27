import type { OrderStatus } from "@sincro/schemas";

// Record y no un objeto suelto: si se agrega un estado y falta su texto, no compila.
export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  CUTTING: "En corte",
  FITTING: "En prueba",
  READY: "Listo",
  DELIVERED: "Entregado",
};

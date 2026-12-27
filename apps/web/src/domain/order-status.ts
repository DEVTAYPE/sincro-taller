import { ORDER_STATUSES, type OrderResponse, type OrderStatus } from "@sincro/schemas";

// Record y no un objeto suelto: si se agrega un estado y falta su texto, no compila.
export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  CUTTING: "En corte",
  FITTING: "En prueba",
  READY: "Listo",
  DELIVERED: "Entregado",
};

// Solo se avanza al siguiente: un pedido entregado no tiene ninguno.
export function nextStatus(status: OrderStatus): OrderStatus | undefined {
  return ORDER_STATUSES[ORDER_STATUSES.indexOf(status) + 1];
}

interface StatusChangeFailure {
  // El estado al que se quiso pasar.
  target: OrderStatus;
  // La API lo rechazó porque el pedido ya no estaba en el estado anterior.
  isConflict: boolean;
  message: string;
}

// "order" es el pedido consultado después del fallo. Devuelve null si no hay nada que avisar.
export function describeStatusFailure(
  { customerName, status }: OrderResponse,
  { target, isConflict, message }: StatusChangeFailure,
): string | null {
  const isUnchanged = nextStatus(status) === target;
  if (isConflict) {
    // Los estados no retroceden: si se ve el de antes, es que no se pudo consultar el real.
    return isUnchanged
      ? `El pedido de ${customerName} ya había cambiado, pero no pudimos consultar su estado actual. Inténtalo de nuevo`
      : `El pedido de ${customerName} ya había cambiado. Su estado actual es ${STATUS_LABELS[status]}`;
  }
  // El cambio sí se guardó y solo se perdió la respuesta: decir que no se pudo sería falso.
  if (!isUnchanged) return null;
  return `No pudimos pasar el pedido de ${customerName} a ${STATUS_LABELS[target]}. ${message}`;
}

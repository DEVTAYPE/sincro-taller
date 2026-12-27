import type { OrderStatus } from "@sincro/schemas";
import { STATUS_LABELS } from "../../domain/order-status";

interface StatusBadgeProps {
  status: OrderStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`status status--${status.toLowerCase()}`}>{STATUS_LABELS[status]}</span>;
}

import type { OrderResponse } from "@sincro/schemas";
import { formatCents, formatDate } from "../../domain/format";
import { STATUS_LABELS } from "../../domain/order-status";

interface OrderListProps {
  orders: OrderResponse[];
  // Los pedidos son de una consulta anterior, y la respuesta nueva aún no llega.
  isUpdating: boolean;
}

export function OrderList({ orders, isUpdating }: OrderListProps) {
  return (
    // role="list" parece redundante, pero Safari deja de anunciar una lista sin viñetas.
    <ul role="list" aria-label="Pedidos" aria-busy={isUpdating} className="order-list">
      {orders.map((order) => (
        <li key={order.id}>
          <dl className="order">
            <div>
              <dt>Cliente</dt>
              <dd className="order__customer">{order.customerName}</dd>
            </div>
            <div>
              <dt>Prenda</dt>
              <dd>{order.garment}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <span className={`status status--${order.status.toLowerCase()}`}>{STATUS_LABELS[order.status]}</span>
              </dd>
            </div>
            <div>
              <dt>Entrega</dt>
              <dd>
                <time dateTime={order.dueDate}>{formatDate(order.dueDate)}</time>
              </dd>
            </div>
            <div>
              <dt>Saldo</dt>
              <dd className="order__balance">{formatCents(order.balanceCents)}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

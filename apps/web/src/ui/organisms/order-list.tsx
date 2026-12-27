import type { OrderResponse } from "@sincro/schemas";
import { Link } from "react-router";
import { formatCents, formatDate } from "../../domain/format";
import { StatusBadge } from "../molecules/status-badge";

interface OrderListProps {
  orders: OrderResponse[];
  // La dirección del listado, con sus filtros: viaja con cada enlace para poder volver.
  listPath: string;
  // Los pedidos son de una consulta anterior, y la respuesta nueva aún no llega.
  isUpdating: boolean;
}

export function OrderList({ orders, listPath, isUpdating }: OrderListProps) {
  return (
    // role="list" parece redundante, pero Safari deja de anunciar una lista sin viñetas.
    <ul role="list" aria-label="Pedidos" aria-busy={isUpdating} className="order-list">
      {orders.map((order) => (
        <li key={order.id}>
          <dl className="order">
            <div>
              <dt>Cliente</dt>
              <dd className="order__customer">
                {/* La prenda distingue los enlaces de dos pedidos del mismo cliente. */}
                <Link to={`/pedidos/${order.id}`} state={{ from: listPath }} aria-describedby={`garment-${order.id}`}>
                  {order.customerName}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Prenda</dt>
              <dd id={`garment-${order.id}`}>{order.garment}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <StatusBadge status={order.status} />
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

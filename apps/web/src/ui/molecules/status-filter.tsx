import { ORDER_STATUSES, type OrderQuery, type OrderStatus } from "@sincro/schemas";
import { Link } from "react-router";
import { toSearchParams } from "../../domain/order-query";
import { STATUS_LABELS } from "../../domain/order-status";

interface StatusFilterProps {
  query: OrderQuery;
}

// undefined es «Todos»: así se representa la falta de filtro en la consulta.
const OPTIONS: (OrderStatus | undefined)[] = [undefined, ...ORDER_STATUSES];

// Enlaces y no un <select>: cada elección crea historial sin código y se puede abrir en otra
// pestaña. Recorrer un <select> con las flechas crearía una entrada por cada opción.
export function StatusFilter({ query }: StatusFilterProps) {
  return (
    <nav aria-label="Filtrar por estado">
      <ul className="status-filter">
        {OPTIONS.map((status) => (
          <li key={status ?? "ALL"}>
            <Link
              to={{ search: toSearchParams({ ...query, status, page: 1 }).toString() }}
              aria-current={status === query.status ? "true" : undefined}
              className="status-filter__link"
            >
              {status ? STATUS_LABELS[status] : "Todos"}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

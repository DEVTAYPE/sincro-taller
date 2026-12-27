import { MEASUREMENTS, type OrderResponse } from "@sincro/schemas";
import type { ReactNode } from "react";
import { formatCents, formatDate } from "../../domain/format";
import { MEASUREMENT_LABELS } from "../../domain/measurements";
import { StatusBadge } from "../molecules/status-badge";

interface DatumProps {
  term: string;
  children: ReactNode;
}

function Datum({ term, children }: DatumProps) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface OrderSheetProps {
  order: OrderResponse;
}

export function OrderSheet({ order }: OrderSheetProps) {
  // Solo las registradas, en el orden del formulario.
  const measurements = MEASUREMENTS.filter((name) => order.measurements[name] !== undefined);

  return (
    <div className="order-sheet">
      <dl className="order-sheet__data">
        <Datum term="Cliente">{order.customerName}</Datum>
        <Datum term="Teléfono">{order.customerPhone}</Datum>
        <Datum term="Prenda">{order.garment}</Datum>
        <Datum term="Estado">
          {/* Quien pulsa «Pasar a…» sigue en el botón: sin esto, un lector de pantalla no diría que cambió. */}
          <div aria-live="polite">
            <StatusBadge status={order.status} />
          </div>
        </Datum>
        <Datum term="Entrega">
          <time dateTime={order.dueDate}>{formatDate(order.dueDate)}</time>
        </Datum>
        <Datum term="Total">{formatCents(order.totalCents)}</Datum>
        <Datum term="Adelanto">{formatCents(order.depositCents)}</Datum>
        <Datum term="Saldo">
          <strong>{formatCents(order.balanceCents)}</strong>
        </Datum>
      </dl>

      <section className="order-sheet__section">
        <h2>Medidas</h2>
        {measurements.length > 0 ? (
          <dl className="order-sheet__measurements">
            {measurements.map((name) => (
              <Datum key={name} term={MEASUREMENT_LABELS[name]}>
                {order.measurements[name]} cm
              </Datum>
            ))}
          </dl>
        ) : (
          <p>Sin medidas registradas</p>
        )}
      </section>

      <section className="order-sheet__section">
        <h2>Notas</h2>
        <p className="order-sheet__notes">{order.notes ?? "Sin notas"}</p>
      </section>
    </div>
  );
}

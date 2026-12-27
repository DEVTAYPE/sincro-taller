import { ORDER_STATUSES, type TrackingResponse } from "@sincro/schemas";
import { formatCents, formatDate } from "../../domain/format";
import { STATUS_LABELS } from "../../domain/order-status";
import { Datum } from "../molecules/datum";
import { StatusBadge } from "../molecules/status-badge";

interface TrackingSummaryProps {
  tracking: TrackingResponse;
}

export function TrackingSummary({ tracking }: TrackingSummaryProps) {
  return (
    <dl className="order-sheet order-sheet__data">
      <Datum term="Prenda">{tracking.garment}</Datum>
      <Datum term="Estado">
        {/* Al volver a la pestaña puede llegar otro estado. Se lee entera: solo con lo que cambió se oiría también el anterior. */}
        <ol className="tracking-steps" aria-live="polite" aria-atomic="true">
          {ORDER_STATUSES.map((status) =>
            status === tracking.status ? (
              // Con texto además de aria-current: no todos los lectores de pantalla lo anuncian fuera de un enlace.
              <li key={status} aria-current="step">
                <StatusBadge status={status} /> (estado actual)
              </li>
            ) : (
              <li key={status}>{STATUS_LABELS[status]}</li>
            ),
          )}
        </ol>
      </Datum>
      <Datum term="Entrega">
        <time dateTime={tracking.dueDate}>{formatDate(tracking.dueDate)}</time>
      </Datum>
      <Datum term="Saldo">
        <strong>{tracking.balanceCents === 0 ? "Pagado" : formatCents(tracking.balanceCents)}</strong>
      </Datum>
    </dl>
  );
}

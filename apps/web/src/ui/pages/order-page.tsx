import { useRef } from "react";
import { Link, useLocation, useOutletContext, useParams } from "react-router";
import { useOrder } from "../../application/use-order";
import type { OrderFailure } from "../../domain/notice";
import { readReturnPath } from "../../domain/return-path";
import { AdvanceStatus } from "../organisms/advance-status";
import { CopyTrackingLink } from "../organisms/copy-tracking-link";
import { DeleteOrder } from "../organisms/delete-order";
import { OrderSheet } from "../organisms/order-sheet";
import { OrderFallback } from "../templates/order-fallback";
import { PageLayout } from "../templates/page-layout";

// Fijo, y sin el nombre del cliente: el título de la pestaña queda en el historial del navegador.
const TAB_TITLE = "Ficha del pedido";

export function OrderPage() {
  const { id = "" } = useParams();
  const returnPath = readReturnPath(useLocation().state);
  const { order, failure, refetch } = useOrder(id);
  // De la página protegida, que muestra el aviso: así sigue a quien sale de la ficha antes de la respuesta.
  const showFailure = useOutletContext<(failure: OrderFailure | null) => void>();
  const title = useRef<HTMLHeadingElement>(null);

  // Con el pedido a la vista, un fallo al actualizarlo no lo quita, salvo que ya no exista.
  if (!order || failure?.isNotFound) {
    return <OrderFallback tabTitle={TAB_TITLE} failure={failure} returnPath={returnPath} onRetry={() => void refetch()} />;
  }

  // key: al saltar en el historial a la ficha de otro pedido, React Router no desmonta la página, y se conservarían
  // el diálogo abierto y el aviso de la copia.
  return (
    <PageLayout key={order.id} title={`Pedido de ${order.customerName}`} tabTitle={TAB_TITLE} titleRef={title}>
      <AdvanceStatus order={order} onFailure={showFailure} titleRef={title} />
      <div className="order-actions">
        <Link to={`/pedidos/${order.id}/editar`} state={{ from: returnPath }} className="button button--secondary">
          Editar pedido
        </Link>
        <Link to={returnPath} className="button button--secondary">
          Volver a los pedidos
        </Link>
        {/* El último: su aviso y su campo aparecen debajo, y Tab sigue el mismo orden que la vista. */}
        <CopyTrackingLink trackingToken={order.trackingToken} />
      </div>
      <OrderSheet order={order} />
      <DeleteOrder order={order} returnPath={returnPath} />
    </PageLayout>
  );
}

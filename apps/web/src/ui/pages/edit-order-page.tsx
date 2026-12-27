import { useLocation, useParams } from "react-router";
import { useOrder } from "../../application/use-order";
import { readReturnPath } from "../../domain/return-path";
import { OrderForm } from "../organisms/order-form";
import { OrderFallback } from "../templates/order-fallback";
import { PageLayout } from "../templates/page-layout";

const TITLE = "Editar pedido";

export function EditOrderPage() {
  const { id = "" } = useParams();
  const returnPath = readReturnPath(useLocation().state);
  // Al volver a la pestaña no se consulta otra vez: la carga reemplazaría al formulario, y se perdería
  // lo escrito.
  const { order, failure, isFetching, refetch } = useOrder(id, { refetchOnWindowFocus: false });

  // Espera la respuesta aunque el pedido ya esté en memoria: los campos no se actualizan después de
  // aparecer, y guardar datos viejos desharía sin avisar un cambio hecho en otra pestaña.
  if (isFetching || failure || !order) {
    return (
      <OrderFallback
        tabTitle={TITLE}
        failure={isFetching ? null : failure}
        returnPath={returnPath}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <PageLayout title={TITLE}>
      <OrderForm order={order} returnPath={returnPath} />
    </PageLayout>
  );
}

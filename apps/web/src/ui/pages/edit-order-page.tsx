import type { OrderResponse } from "@sincro/schemas";
import { useState } from "react";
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
  // Al volver a la pestaña no se consulta otra vez: el formulario ya no usa la respuesta.
  const { order, failure, isFetching, refetch } = useOrder(id, { refetchOnWindowFocus: false });
  // El pedido con que se abrió el formulario. Un cambio de estado en curso lo consulta otra vez al terminar, y
  // la carga reemplazaría al formulario: se perdería lo escrito.
  const [opened, setOpened] = useState<{ id: string; order: OrderResponse }>();
  const isOpen = opened?.id === id;

  // Espera la respuesta aunque el pedido ya esté en memoria: los campos no se actualizan después de
  // aparecer, y guardar datos viejos desharía sin avisar un cambio hecho en otra pestaña.
  if (!isOpen && order && !isFetching && !failure) setOpened({ id, order });

  if (!isOpen) {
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
      <OrderForm order={opened.order} returnPath={returnPath} />
    </PageLayout>
  );
}

import type { OrderResponse } from "@sincro/schemas";
import { useId, useRef } from "react";
import { useNavigate } from "react-router";
import { useDeleteOrder } from "../../application/use-delete-order";
import { Button } from "../atoms/button";

interface DeleteOrderProps {
  order: OrderResponse;
  // El listado del que se vino, con sus filtros.
  returnPath: string;
}

export function DeleteOrder({ order, returnPath }: DeleteOrderProps) {
  const { remove, isDeleting, error } = useDeleteOrder(order.id);
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  function handleConfirm(): void {
    remove({
      onSuccess: () => {
        // Antes de navegar: con el diálogo abierto, un lector de pantalla no lee el resto de la página, y
        // Chrome no anunciaría el aviso.
        dialog.current?.close();
        // replace: «Atrás» no debe volver a la ficha de un pedido que ya no existe.
        void navigate(returnPath, { replace: true, state: { notice: "Pedido eliminado" } });
      },
      // Por el mismo motivo: el aviso va en la ficha.
      onError: () => dialog.current?.close(),
    });
  }

  // Durante la espera no se cierra: parecería que la eliminación se detuvo.
  function handleCancel(): void {
    if (!isDeleting) dialog.current?.close();
  }

  return (
    <div className="delete-order">
      {error && (
        <p role="alert" className="notice notice--error">
          No pudimos eliminar el pedido. {error.message}
        </p>
      )}
      <Button variant="danger" onClick={() => dialog.current?.showModal()}>
        Eliminar pedido
      </Button>
      {/* showModal mantiene el foco dentro y, al cerrar, lo devuelve al botón. Escape llega como "cancel". */}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        // onCancel detiene el primer Escape y esto, también los siguientes, en los navegadores que lo conocen.
        closedby={isDeleting ? "none" : undefined}
        onCancel={(event) => {
          if (isDeleting) event.preventDefault();
        }}
        className="dialog"
      >
        <h2 id={titleId}>¿Eliminar este pedido?</h2>
        <p id={descriptionId}>
          Se eliminará el pedido de {order.customerName} y su enlace de seguimiento dejará de funcionar. No se puede deshacer
        </p>
        <div className="dialog__actions">
          {/* Va primero porque recibe el foco al abrir: un Enter repetido no debe eliminar. */}
          <Button variant="secondary" aria-disabled={isDeleting} onClick={handleCancel}>
            Cancelar
          </Button>
          <Button variant="danger" aria-disabled={isDeleting} onClick={handleConfirm}>
            Sí, eliminar
          </Button>
        </div>
        <p role="status">{isDeleting && "Eliminando…"}</p>
      </dialog>
    </div>
  );
}

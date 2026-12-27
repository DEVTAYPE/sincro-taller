import type { OrderResponse } from "@sincro/schemas";
import { useCallback, useState, type RefObject } from "react";
import { useAdvanceStatus } from "../../application/use-advance-status";
import type { OrderFailure } from "../../domain/notice";
import { nextStatus, STATUS_LABELS } from "../../domain/order-status";
import { Button } from "../atoms/button";

interface AdvanceStatusProps {
  order: OrderResponse;
  onFailure: (failure: OrderFailure | null) => void;
  // Recibe el foco si el botón desaparece mientras lo tiene.
  titleRef: RefObject<HTMLElement | null>;
}

export function AdvanceStatus({ order, onFailure, titleRef }: AdvanceStatusProps) {
  const { advance, isChanging } = useAdvanceStatus(order.id, onFailure);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const status = nextStatus(order.status);
  // Se lee aquí y no al cargar el archivo, para que cada prueba elija su valor.
  const isTestMode = import.meta.env.VITE_TEST_MODE === "true";

  // React llama a la función que devuelve antes de quitar el bloque de la página, cuando todavía se sabe si
  // el foco estaba dentro. Después ya se habría perdido.
  const keepFocus = useCallback(
    (block: HTMLDivElement) => () => {
      if (block.contains(document.activeElement)) titleRef.current?.focus();
    },
    [titleRef],
  );

  if (!status) return null;

  return (
    <div ref={keepFocus} className="advance-status">
      {/* aria-disabled y no disabled, que quitaría el foco del botón durante el cambio. */}
      <Button aria-disabled={isChanging} onClick={() => advance({ status, simulateFailure: isTestMode && simulateFailure })}>
        Pasar a {STATUS_LABELS[status]}
      </Button>
      {isTestMode && (
        <label className="advance-status__test-mode">
          <input type="checkbox" checked={simulateFailure} onChange={(event) => setSimulateFailure(event.target.checked)} />
          Simular fallo del servidor
        </label>
      )}
    </div>
  );
}

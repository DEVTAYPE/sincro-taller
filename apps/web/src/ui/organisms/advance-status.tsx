import type { OrderResponse, OrderStatus } from "@sincro/schemas";
import { useCallback, useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { useAdvanceStatus } from "../../application/use-advance-status";
import type { OrderFailure } from "../../domain/notice";
import { nextStatus, STATUS_LABELS } from "../../domain/order-status";
import { Button } from "../atoms/button";

// Más que los 500 ms que Windows usa para el doble clic y para empezar a repetir una tecla mantenida: un lector
// de pantalla puede quedarse con la tecla y entregar solo los clics.
const DOUBLE_PRESS_MS = 700;

// Al mantener Enter, el navegador repite el clic.
function ignoreHeldEnter(event: KeyboardEvent): void {
  if (event.key === "Enter" && event.repeat) event.preventDefault();
}

interface AdvanceStatusProps {
  order: OrderResponse;
  onFailure: (failure: OrderFailure | null) => void;
  // Recibe el foco si el botón desaparece mientras lo tiene.
  titleRef: RefObject<HTMLElement | null>;
}

export function AdvanceStatus({ order, onFailure, titleRef }: AdvanceStatusProps) {
  const { advance, isChanging } = useAdvanceStatus(order.id, onFailure);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const lastPress = useRef(-Infinity);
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

  // El bloqueo termina cuando la API responde y, si responde rápido, el segundo clic de un doble clic ya pulsaría
  // el estado siguiente. Un avance de más no se puede deshacer.
  function handleClick({ timeStamp }: MouseEvent, status: OrderStatus): void {
    const isRepeated = timeStamp - lastPress.current < DOUBLE_PRESS_MS;
    lastPress.current = timeStamp;
    if (!isRepeated) advance({ status, simulateFailure: isTestMode && simulateFailure });
  }

  return (
    <div ref={keepFocus} className="advance-status">
      {/* aria-disabled y no disabled, que quitaría el foco del botón durante el cambio. */}
      <Button aria-disabled={isChanging} onKeyDown={ignoreHeldEnter} onClick={(event) => handleClick(event, status)}>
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

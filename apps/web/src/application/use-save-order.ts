import type { OrderInput } from "@sincro/schemas";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FieldErrors } from "../domain/field-errors";
import { ApiError } from "../infrastructure/api-client";
import { createOrder, updateOrder } from "../infrastructure/orders-api";
import { orderKey } from "./use-order";
import { checkWorkshop } from "./use-workshop-check";

// El pedido no llegó a enviarse.
class NotSentError extends Error {}

export interface SaveFailure {
  message: string;
  // Vacío si el fallo no corresponde a ningún campo.
  fieldErrors: FieldErrors;
  needsLogin: boolean;
  // No llegó una respuesta de la API: no se sabe si guardó el pedido.
  isUnconfirmed: boolean;
}

// Traduce ApiError para el formulario, que no puede importarlo: "ui" no conoce "infrastructure".
export function toSaveFailure(error: Error): SaveFailure {
  const apiError = error instanceof ApiError ? error : undefined;
  return {
    message: error.message,
    fieldErrors: apiError?.body?.errors ?? {},
    needsLogin: apiError?.status === 401,
    isUnconfirmed: !(error instanceof NotSentError) && !apiError?.body,
  };
}

// Con un id edita ese pedido; sin él, crea uno.
export function useSaveOrder(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (order: OrderInput) => {
      const isSameWorkshop = await checkWorkshop(queryClient).catch((error: Error) => {
        throw new NotSentError(error.message, { cause: error });
      });
      // Queda sin respuesta a propósito: la página protegida ya reemplaza al formulario por su aviso, y un
      // error se vería un instante antes.
      if (!isSameWorkshop) return new Promise<never>(() => undefined);
      return id ? updateOrder(id, order) : createOrder(order);
    },
    onSuccess: (order) => {
      const queryKey = orderKey(order.id);
      // Quien canceló durante el envío ya está en la ficha, que consulta el pedido otra vez: esa
      // respuesta puede ser anterior al cambio y llegar después.
      void queryClient.cancelQueries({ queryKey });
      // Con el pedido en memoria, la ficha aparece completa y sin carga.
      queryClient.setQueryData(queryKey, order);
      // Se vacían los listados en vez de corregirlos: la fecha decide en qué página va cada pedido.
      // Con invalidateQueries, al volver se verían un instante los datos anteriores. Con
      // removeQueries, el listado de quien canceló durante el envío se quedaría cargando.
      void queryClient.resetQueries({ queryKey: ["orders"] });
    },
  });
}

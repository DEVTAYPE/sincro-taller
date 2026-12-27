import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FieldErrors } from "../domain/field-errors";
import { ApiError } from "../infrastructure/api-client";
import { createOrder } from "../infrastructure/orders-api";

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
    isUnconfirmed: !apiError?.body,
  };
}

export function useSaveOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createOrder,
    onSuccess: () => {
      // Se vacían los listados en vez de corregirlos: la fecha decide en qué página va cada pedido.
      // Con invalidateQueries, al volver se verían un instante los datos anteriores. Con
      // removeQueries, el listado de quien canceló durante el envío se quedaría cargando.
      void queryClient.resetQueries({ queryKey: ["orders"] });
    },
  });
}

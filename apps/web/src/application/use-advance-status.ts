import { orderQuerySchema, type OrderListResponse, type OrderResponse, type OrderStatus } from "@sincro/schemas";
import { useIsMutating, useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { OrderFailure } from "../domain/notice";
import { withOrderStatus } from "../domain/order-list-update";
import { describeStatusFailure } from "../domain/order-status";
import { ApiError } from "../infrastructure/api-client";
import { advanceStatus } from "../infrastructure/orders-api";
import { orderKey } from "./use-order";
import { waitForWorkshop } from "./use-workshop-check";

interface StatusChange {
  status: OrderStatus;
  simulateFailure: boolean;
}

// "onFailure" recibe el aviso de un fallo, también si la ficha ya no está en pantalla, y null al empezar
// otro intento.
export function useAdvanceStatus(id: string, onFailure: (failure: OrderFailure | null) => void) {
  const queryClient = useQueryClient();
  const queryKey = orderKey(id);
  const mutationKey = ["advance-status", id];
  // Se pregunta por el cambio a la memoria y no a este componente: al salir de la ficha y volver, sigue
  // en curso.
  const isChanging = useIsMutating({ mutationKey }) > 0;

  const { mutate } = useMutation({
    mutationKey,
    mutationFn: async ({ status, simulateFailure }: StatusChange) => {
      await waitForWorkshop(queryClient);
      return advanceStatus(id, status, { simulateFailure });
    },
    onMutate: async ({ status }) => {
      // Una consulta que ya salió trae el estado anterior y, al llegar después, taparía el nuevo.
      await Promise.all([queryClient.cancelQueries({ queryKey }), queryClient.cancelQueries({ queryKey: ["orders"] })]);

      const order = queryClient.getQueryData<OrderResponse>(queryKey);
      const lists = queryClient.getQueriesData<OrderListResponse>({ queryKey: ["orders"] });
      queryClient.setQueryData(queryKey, order && { ...order, status });
      for (const [listKey, list] of lists) {
        const { status: filter } = orderQuerySchema.parse(listKey[1]);
        queryClient.setQueryData(listKey, list && withOrderStatus(list, filter, { id, status }));
      }
      const copies: [QueryKey, unknown][] = [[queryKey, order], ...lists];
      return copies;
    },
    onError: (_error, _change, copies = []) => {
      // Solo lo que sigue en memoria: si se cerró la sesión, restaurar devolvería los pedidos de este
      // taller justo antes de que entre otro.
      for (const [key, copy] of copies) queryClient.setQueryData(key, (current: unknown) => current && copy);
    },
    // El cambio sigue en curso hasta que llega el pedido: con un 409 es la única forma de saber en qué
    // estado está, y el botón no debe permitir otro avance antes.
    onSettled: async (_order, error, { status }) => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      // "all": si ya se salió de la ficha, nadie usa esta consulta, y por defecto no se repetiría.
      await queryClient.invalidateQueries({ queryKey, refetchType: "all" });

      const order = queryClient.getQueryData<OrderResponse>(queryKey);
      if (!error || !order) return;
      const isConflict = error instanceof ApiError && error.status === 409;
      const message = describeStatusFailure(order, { target: status, isConflict, message: error.message });
      if (message) onFailure({ orderId: id, message });
    },
  });

  function advance(change: StatusChange): void {
    // isChanging cambia un instante después: dos clics seguidos enviarían dos cambios.
    if (queryClient.isMutating({ mutationKey }) > 0) return;
    onFailure(null);
    mutate(change);
  }

  return { advance, isChanging };
}

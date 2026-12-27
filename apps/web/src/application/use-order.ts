import { useQuery, type QueryClient } from "@tanstack/react-query";
import { ApiError } from "../infrastructure/api-client";
import { fetchOrder } from "../infrastructure/orders-api";

// Distinta de la de los listados, ["orders", …]: vaciarlos no borra el pedido.
export const orderKey = (id: string) => ["order", id];

export const isNotFound = (error: Error | null | undefined) => error instanceof ApiError && error.status === 404;

// Si la última consulta del pedido respondió que no existe. Sus datos pueden seguir en memoria.
export function isOrderMissing(queryClient: QueryClient, id: string): boolean {
  return isNotFound(queryClient.getQueryState(orderKey(id))?.error);
}

interface OrderOptions {
  refetchOnWindowFocus?: false;
}

export function useOrder(id: string, options: OrderOptions = {}) {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: orderKey(id),
    queryFn: ({ signal }) => fetchOrder(id, signal),
    ...options,
  });

  return {
    order: data,
    // Traduce ApiError, que "ui" no puede importar. Puede haber fallo y pedido a la vez: el que ya
    // estaba en memoria.
    failure: error && { message: error.message, isNotFound: isNotFound(error) },
    isFetching,
    refetch,
  };
}

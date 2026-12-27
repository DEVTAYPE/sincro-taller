import { useQuery } from "@tanstack/react-query";
import { ApiError } from "../infrastructure/api-client";
import { fetchOrder } from "../infrastructure/orders-api";

// Distinta de la de los listados, ["orders", …]: vaciarlos no borra el pedido.
export const orderKey = (id: string) => ["order", id];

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
    failure: error && { message: error.message, isNotFound: error instanceof ApiError && error.status === 404 },
    isFetching,
    refetch,
  };
}

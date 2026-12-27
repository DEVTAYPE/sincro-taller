import { useQuery } from "@tanstack/react-query";
import { fetchTracking } from "../infrastructure/orders-api";
import { isNotFound } from "./use-order";

export function useTracking(token: string) {
  const { data, error, refetch } = useQuery({
    queryKey: ["tracking", token],
    queryFn: ({ signal }) => fetchTracking(token, signal),
    // La regla general no repite una consulta fallida. Con datos a la vista sí hace falta: si no, tras un momento
    // sin señal el cliente vería el estado viejo hasta recargar. Tras un 404 no: si después fallara la red,
    // reaparecerían los datos de un pedido eliminado.
    refetchOnWindowFocus: ({ state }) => (state.data ? !isNotFound(state.error) : state.status !== "error"),
  });

  return {
    tracking: data,
    // Como en useOrder: puede haber fallo y datos a la vez, los que ya estaban en memoria.
    failure: error && { message: error.message, isNotFound: isNotFound(error) },
    refetch,
  };
}

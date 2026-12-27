import type { OrderQuery } from "@sincro/schemas";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { searchOrders } from "../infrastructure/orders-api";

export function useSearchOrders(query: OrderQuery) {
  return useQuery({
    // Con todos los filtros en la clave, cada respuesta se guarda con los suyos: una que llega
    // tarde nunca aparece en el lugar de la actual.
    queryKey: ["orders", query],
    queryFn: () => searchOrders(query),
    // La lista anterior sigue visible mientras llega la nueva. Sin esto, cada cambio de filtro
    // vaciaría la pantalla.
    placeholderData: keepPreviousData,
  });
}

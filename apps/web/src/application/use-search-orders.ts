import type { OrderQuery } from "@sincro/schemas";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { searchOrders } from "../infrastructure/orders-api";

// Más que el tiempo entre dos letras de quien escribe seguido, y poco para quien ya terminó.
const SEARCH_PAUSE_MS = 300;

export function useSearchOrders(query: OrderQuery) {
  // El texto de la consulta anterior. Empieza con el de la URL: la primera carga no espera.
  const previousText = useRef(query.q);

  return useQuery({
    // Con todos los filtros en la clave, cada respuesta se guarda con los suyos: una que llega
    // tarde nunca aparece en el lugar de la actual.
    queryKey: ["orders", query],
    // TanStack Query cancela la consulta cuando otra la reemplaza. Si aún esperaba, su petición no
    // llega a salir: al escribir seguido, la API recibe solo el texto final. Estado y página no
    // cambian el texto, y piden al momento.
    queryFn: async ({ signal }) => {
      const textChanged = query.q !== previousText.current;
      // Se anota antes de esperar: así cuenta cada letra, aunque su petición no llegue a salir.
      previousText.current = query.q;
      if (textChanged) {
        await new Promise((resolve) => setTimeout(resolve, SEARCH_PAUSE_MS));
        signal.throwIfAborted();
      }
      return searchOrders(query, signal);
    },
    // La lista anterior sigue visible mientras llega la nueva. Sin esto, cada cambio de filtro
    // vaciaría la pantalla.
    placeholderData: keepPreviousData,
  });
}

import { QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "../infrastructure/api-client";
import { SESSION_KEY } from "./use-session";

export function createQueryClient(): QueryClient {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      // Los reintentos por defecto dejarían cada pantalla unos 7 segundos en carga antes de
      // mostrar el error, que ya ofrece «Reintentar».
      // "always": sin red, TanStack Query pausa las peticiones y el usuario no vería ningún
      // aviso. Un cambio en pausa se enviaría además al volver la red, cuando ya no lo espera.
      queries: {
        retry: false,
        networkMode: "always",
        // Al volver a la pestaña se actualizan los datos, pero no se repite una consulta fallida:
        // pasaría a carga, y desaparecerían «Reintentar» con el foco dentro o el login a medio
        // escribir.
        refetchOnWindowFocus: (query) => query.state.status !== "error",
      },
      mutations: { networkMode: "always" },
    },
    queryCache: new QueryCache({
      // La sesión venció: la página protegida lo observa y lleva al login. Así ninguna
      // pantalla tiene que tratar el 401.
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401) queryClient.setQueryData(SESSION_KEY, null);
      },
    }),
  });
  return queryClient;
}

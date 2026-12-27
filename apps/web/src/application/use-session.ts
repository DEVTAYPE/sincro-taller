import { useQuery } from "@tanstack/react-query";
import { fetchSession } from "../infrastructure/auth-api";

export const SESSION_KEY = ["session"];

// Devuelve el taller, o null si no hay sesión.
export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: ({ signal }) => fetchSession(signal),
    // No hace falta volver a preguntar: la API comprueba la sesión en cada petición de datos,
    // y un 401 la termina desde query-client.ts.
    staleTime: Infinity,
  });
}

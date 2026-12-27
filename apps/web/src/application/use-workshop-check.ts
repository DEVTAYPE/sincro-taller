import type { SessionUser } from "@sincro/schemas";
import { focusManager, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { fetchSession } from "../infrastructure/auth-api";
import { SESSION_KEY } from "./use-session";

// La cookie es de todo el navegador: en otra pestaña pudo iniciar sesión otro taller. En ese caso
// devuelve false, borra los datos del anterior y pone la sesión a nombre del nuevo.
export async function checkWorkshop(queryClient: QueryClient): Promise<boolean> {
  const current = queryClient.getQueryData<SessionUser | null>(SESSION_KEY);
  if (!current) return true;

  const session = await fetchSession();
  // null: la sesión solo venció. Anotarlo aquí llevaría al login, y se perdería lo escrito.
  if (!session || session.id === current.id) return true;

  queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== SESSION_KEY[0] });
  // También los cambios en curso: los de waitForWorkshop no terminan nunca y, si vuelve el primer taller, sus
  // botones seguirían bloqueados.
  queryClient.getMutationCache().clear();
  queryClient.setQueryData(SESSION_KEY, session);
  return false;
}

// Antes de enviar un cambio. Si la sesión es de otro taller no termina nunca, a propósito: la página protegida
// ya reemplaza la pantalla por su aviso, y un error se vería un instante antes.
export async function waitForWorkshop(queryClient: QueryClient): Promise<void> {
  const isSameWorkshop = await checkWorkshop(queryClient);
  if (!isSameWorkshop) await new Promise<never>(() => undefined);
}

// Al volver a la pestaña, el mismo momento en que TanStack Query actualiza los datos.
export function useWorkshopCheck(): void {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      focusManager.subscribe((isFocused) => {
        // Si falla no se avisa: nadie pidió nada, y al guardar se comprueba otra vez.
        if (isFocused) checkWorkshop(queryClient).catch(() => undefined);
      }),
    [queryClient],
  );
}

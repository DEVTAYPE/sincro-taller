import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { logOut } from "../infrastructure/auth-api";

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: logOut,
    onSuccess: () => {
      // Sin escribir null en la sesión: la página protegida redirigiría guardando la ruta
      // actual, que puede llevar el nombre de un cliente en la búsqueda.
      queryClient.clear();
      return navigate("/login", { replace: true });
    },
  });
}

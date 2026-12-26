import { useMutation, useQueryClient } from "@tanstack/react-query";
import { logIn } from "../infrastructure/auth-api";
import { SESSION_KEY } from "./use-session";

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logIn,
    onSuccess: (user) => {
      // Si la sesión anterior venció sin cerrarse, sus datos siguen en memoria y podrían ser de
      // otro taller. En el login, lo único en uso es la propia sesión.
      queryClient.removeQueries({ type: "inactive" });
      queryClient.setQueryData(SESSION_KEY, user);
    },
  });
}

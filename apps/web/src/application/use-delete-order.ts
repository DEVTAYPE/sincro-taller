import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteOrder } from "../infrastructure/orders-api";
import { useIsMounted } from "./use-is-mounted";
import { isOrderMissing, orderKey } from "./use-order";
import { waitForWorkshop } from "./use-workshop-check";

// No se ejecutan si se salió de la ficha durante la espera: a quien ya está en otra página no hay que moverlo.
interface DeletionCallbacks {
  onSuccess: () => void;
  onError: () => void;
}

// A diferencia del cambio de estado no es optimista: el pedido sigue a la vista hasta que la API responde.
export function useDeleteOrder(id: string) {
  const queryClient = useQueryClient();
  const queryKey = orderKey(id);
  const mutationKey = ["delete-order", id];
  const isDeleting = useIsMutating({ mutationKey }) > 0;
  const isSheetOpen = useIsMounted();

  const { mutate, error } = useMutation({
    mutationKey,
    mutationFn: async () => {
      await waitForWorkshop(queryClient);
      await deleteOrder(id);
    },
    onSuccess: () => {
      // Si siguiera en memoria, «Atrás» mostraría sus datos otra vez.
      if (isSheetOpen.current) queryClient.removeQueries({ queryKey });
      // Se salió de la ficha y quizá se volvió a ella: quitarlo no la actualizaría. Así consulta otra vez y dice
      // que ya no existe.
      else void queryClient.resetQueries({ queryKey });
      // Se vacían en vez de corregirlos: los pedidos siguientes cambian de página.
      void queryClient.resetQueries({ queryKey: ["orders"] });
    },
    // Puede que ya no exista: lo eliminó otra pestaña o solo se perdió la respuesta. Se espera a la consulta
    // porque en ese caso la ficha lo dice, y un aviso de que no se pudo eliminar sería falso.
    onError: async () => {
      // "all": si ya se salió de la ficha, nadie usa esta consulta, y por defecto no se repetiría.
      await queryClient.invalidateQueries({ queryKey, refetchType: "all" });
      // Los listados guardados todavía lo tienen.
      if (isOrderMissing(queryClient, id)) void queryClient.resetQueries({ queryKey: ["orders"] });
    },
  });

  function remove(callbacks: DeletionCallbacks): void {
    // isDeleting cambia un instante después: dos clics seguidos enviarían dos peticiones.
    if (queryClient.isMutating({ mutationKey }) === 0) mutate(undefined, callbacks);
  }

  return { remove, isDeleting, error };
}

import { act } from "@testing-library/react";
import { delay } from "msw";

// El usuario vuelve a la pestaña después de mirar otra. TanStack Query aprovecha ese momento para
// repetir consultas. Conviene retener la respuesta: con una inmediata, React no llega a mostrar
// la espera y la prueba no la vería.
export async function returnToTab(): Promise<void> {
  await act(async () => {
    window.dispatchEvent(new Event("visibilitychange"));
    await delay(50);
  });
}
